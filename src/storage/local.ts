import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

import { z } from "zod";

import { documentContentTypeSchema } from "@/domain/model";

import { DOWNLOAD_URL_TTL_SECONDS, UPLOAD_URL_TTL_SECONDS, type Storage } from "./storage";

/**
 * Development stand-in for R2: files live in `.data/uploads/` and the browser reaches them
 * through `/api/archivos/<token>`, where the token is an HMAC-signed, expiring grant — the
 * same shape as a presigned URL. Never used in production.
 */
export const LOCAL_ROOT = path.join(process.cwd(), ".data", "uploads");

const grantSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("PUT"),
    key: z.string(),
    contentType: documentContentTypeSchema,
    size: z.int(),
    exp: z.int(),
  }),
  z.object({
    method: z.literal("GET"),
    key: z.string(),
    contentType: documentContentTypeSchema,
    fileName: z.string(),
    exp: z.int(),
  }),
]);
export type LocalGrant = z.infer<typeof grantSchema>;

function sign(payload: string, secret: string) {
  return createHmac("sha256", `local-storage:${secret}`).update(payload).digest("base64url");
}

export function encodeGrant(grant: LocalGrant, secret: string) {
  const payload = Buffer.from(JSON.stringify(grant)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** The grant in a token, or null if it's forged, malformed or expired. */
export function decodeGrant(token: string, secret: string, now = Date.now()): LocalGrant | null {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length > 0) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const grant = grantSchema.parse(JSON.parse(Buffer.from(payload, "base64url").toString()));
    return grant.exp * 1000 > now ? grant : null;
  } catch {
    return null;
  }
}

/** Absolute path for a key, refusing anything that escapes the uploads folder. */
export function localPath(key: string) {
  const file = path.resolve(LOCAL_ROOT, key);
  if (!file.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid storage key.");
  return file;
}

export function createLocalStorage({
  secret,
  baseUrl,
}: {
  secret: string;
  baseUrl: string;
}): Storage {
  const exp = (ttl: number) => Math.floor(Date.now() / 1000) + ttl;
  const url = (grant: LocalGrant) =>
    new URL(`/api/archivos/${encodeGrant(grant, secret)}`, baseUrl).toString();

  return {
    presignUpload(key, { contentType, size }) {
      localPath(key);
      const grant: LocalGrant = {
        method: "PUT",
        key,
        contentType,
        size,
        exp: exp(UPLOAD_URL_TTL_SECONDS),
      };
      return Promise.resolve({ url: url(grant), headers: { "Content-Type": contentType } });
    },

    presignDownload(key, { contentType, fileName }) {
      const grant: LocalGrant = {
        method: "GET",
        key,
        contentType,
        fileName,
        exp: exp(DOWNLOAD_URL_TTL_SECONDS),
      };
      return Promise.resolve(url(grant));
    },

    async inspect(key, bytes) {
      const file = localPath(key);
      try {
        const { size } = await stat(file);
        const handle = await open(file);
        try {
          const head = new Uint8Array(bytes);
          const { bytesRead } = await handle.read(head, 0, bytes, 0);
          return { size, head: head.subarray(0, bytesRead), etag: null };
        } finally {
          await handle.close();
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },

    async move(from, to) {
      const target = localPath(to);
      await ensureParentDir(target);
      try {
        await rename(localPath(from), target);
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        throw error;
      }
    },

    async read(key) {
      const file = localPath(key);
      try {
        const { size } = await stat(file);
        const body = Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
        return { body, size };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },

    async delete(keys) {
      await Promise.all(keys.map((key) => rm(localPath(key), { force: true })));
    },
  };
}

export async function ensureParentDir(file: string) {
  await mkdir(path.dirname(file), { recursive: true });
}

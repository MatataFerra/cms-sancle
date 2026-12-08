import { createReadStream } from "node:fs";
import { stat, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";

import { inlineContentDisposition, MAX_DOCUMENT_BYTES } from "@/domain/documents";
import { env } from "@/env";
import { decodeGrant, ensureParentDir, localPath } from "@/storage/local";

/**
 * Development-only stand-in for R2 presigned URLs (see src/storage/local.ts). The token
 * is the whole authorization, like a presigned URL; it's 404 in production.
 */

function grantFor(token: string, method: "PUT" | "GET") {
  if (process.env.NODE_ENV === "production") return null;
  const grant = decodeGrant(token, env.BETTER_AUTH_SECRET);
  return grant?.method === method ? grant : null;
}

const notFound = () => new Response("Not found", { status: 404 });

export async function PUT(request: Request, ctx: RouteContext<"/api/archivos/[token]">) {
  const grant = grantFor((await ctx.params).token, "PUT");
  if (grant?.method !== "PUT") return notFound();
  if (request.headers.get("content-type") !== grant.contentType) {
    return new Response("Content-Type does not match the signed upload", { status: 403 });
  }
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength !== grant.size || body.byteLength > MAX_DOCUMENT_BYTES) {
    return new Response("Size does not match the signed upload", { status: 403 });
  }
  const file = localPath(grant.key);
  await ensureParentDir(file);
  await writeFile(file, body);
  return new Response(null, { status: 200 });
}

export async function GET(_request: Request, ctx: RouteContext<"/api/archivos/[token]">) {
  const grant = grantFor((await ctx.params).token, "GET");
  if (grant?.method !== "GET") return notFound();
  const file = localPath(grant.key);
  try {
    const { size } = await stat(file);
    const stream = Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
    return new Response(stream, {
      headers: {
        "Content-Type": grant.contentType,
        "Content-Length": String(size),
        "Content-Disposition": inlineContentDisposition(grant.fileName),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return notFound();
  }
}

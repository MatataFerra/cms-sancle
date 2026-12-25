import "server-only";

import {
  CopyObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { inlineContentDisposition } from "@/domain/documents";

import { DOWNLOAD_URL_TTL_SECONDS, UPLOAD_URL_TTL_SECONDS, type Storage } from "./storage";

/** Cloudflare R2 through its S3-compatible API. The bucket stays private. */
export function createR2Storage(config: {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}): Storage {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
  });
  const Bucket = config.bucket;

  return {
    async presignUpload(key, { contentType, size }) {
      // Type and length are part of the signature: the upload fails if they differ.
      const url = await getSignedUrl(
        client,
        new PutObjectCommand({ Bucket, Key: key, ContentType: contentType, ContentLength: size }),
        { expiresIn: UPLOAD_URL_TTL_SECONDS, signableHeaders: new Set(["content-type"]) },
      );
      return { url, headers: { "Content-Type": contentType } };
    },

    presignDownload(key, { contentType, fileName }) {
      return getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket,
          Key: key,
          ResponseContentType: contentType,
          ResponseContentDisposition: inlineContentDisposition(fileName),
        }),
        { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
      );
    },

    async inspect(key, bytes) {
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket, Key: key }));
        const range = await client.send(
          new GetObjectCommand({ Bucket, Key: key, Range: `bytes=0-${String(bytes - 1)}` }),
        );
        const body = range.Body ? await range.Body.transformToByteArray() : new Uint8Array();
        return { size: head.ContentLength ?? 0, head: body, etag: head.ETag ?? null };
      } catch (error) {
        if (error instanceof NotFound) return null;
        if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
          return null;
        }
        throw error;
      }
    },

    async move(from, to, etag) {
      try {
        await client.send(
          new CopyObjectCommand({
            Bucket,
            Key: to,
            CopySource: `${Bucket}/${from}`,
            ...(etag ? { CopySourceIfMatch: etag } : {}),
          }),
        );
      } catch (error) {
        const status = error instanceof S3ServiceException ? error.$metadata.httpStatusCode : 0;
        if (status === 404 || status === 412) return false;
        throw error;
      }
      await client.send(new DeleteObjectCommand({ Bucket, Key: from }));
      return true;
    },

    async read(key) {
      try {
        const object = await client.send(new GetObjectCommand({ Bucket, Key: key }));
        if (!object.Body) return null;
        return {
          body: object.Body.transformToWebStream() as ReadableStream<Uint8Array>,
          size: object.ContentLength ?? 0,
        };
      } catch (error) {
        const status = error instanceof S3ServiceException ? error.$metadata.httpStatusCode : 0;
        if (status === 404) return null;
        throw error;
      }
    },

    async delete(keys) {
      // DeleteObjects takes at most 1000 keys per request.
      for (let i = 0; i < keys.length; i += 1000) {
        const { Errors } = await client.send(
          new DeleteObjectsCommand({
            Bucket,
            Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true },
          }),
        );
        // The request succeeds even when some objects weren't deleted.
        if (Errors?.length) {
          const codes = [...new Set(Errors.map((e) => e.Code))].join(", ");
          throw new Error(`R2 didn't delete ${String(Errors.length)} objects (${codes}).`);
        }
      }
    },
  };
}

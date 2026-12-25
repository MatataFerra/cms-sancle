import type { DocumentContentType } from "@/domain/model";

/** Private object storage. Browsers only reach objects through short-lived signed URLs. */
export type Storage = {
  /** URL the browser PUTs the file to, plus the headers it must send exactly. */
  presignUpload(
    key: string,
    file: { contentType: DocumentContentType; size: number },
  ): Promise<{ url: string; headers: Record<string, string> }>;
  /** Short-lived URL that shows the file in the browser with its original name. */
  presignDownload(
    key: string,
    file: { contentType: DocumentContentType; fileName: string },
  ): Promise<string>;
  /**
   * Size, first bytes and version tag of a stored object, or null when it doesn't exist.
   * `etag` changes whenever the object is overwritten.
   */
  inspect(
    key: string,
    bytes: number,
  ): Promise<{ size: number; head: Uint8Array; etag: string | null } | null>;
  /**
   * Moves an object, only if it's still the version `etag` names (so bytes swapped in after
   * `inspect` aren't moved). Returns false when it changed or is gone.
   */
  move(from: string, to: string, etag: string | null): Promise<boolean>;
  /** Throws if any object couldn't be deleted; ones that don't exist count as deleted. */
  delete(keys: string[]): Promise<void>;
  /** The object's bytes as a stream, or null when it doesn't exist. */
  read(key: string): Promise<{ body: ReadableStream<Uint8Array>; size: number } | null>;
};

/** Only has to cover the time to start the request; the PUT goes to a pending key anyway. */
export const UPLOAD_URL_TTL_SECONDS = 3 * 60;
export const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;

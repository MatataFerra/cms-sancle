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
  /** Size and first bytes of a stored object, or null when it doesn't exist. */
  inspect(key: string, bytes: number): Promise<{ size: number; head: Uint8Array } | null>;
  delete(keys: string[]): Promise<void>;
};

export const UPLOAD_URL_TTL_SECONDS = 10 * 60;
export const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;

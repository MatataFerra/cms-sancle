import type { BookingDocument, DocumentContentType, DocumentType } from "./model";

/** Required per guest booking: holder's ID, signed contract, deposit receipt (spec §2). */
export const REQUIRED_DOCUMENT_TYPES = ["id_card", "contract", "deposit_receipt"] as const;

export function documentChecklist(documents: readonly Pick<BookingDocument, "type">[]) {
  return REQUIRED_DOCUMENT_TYPES.map((type) => ({
    type,
    uploaded: documents.some((d) => d.type === type),
  }));
}

export function missingDocumentTypes(documents: readonly Pick<BookingDocument, "type">[]) {
  return documentChecklist(documents)
    .filter((item) => !item.uploaded)
    .map((item) => item.type);
}

export function isDocumentationComplete(documents: readonly Pick<BookingDocument, "type">[]) {
  return missingDocumentTypes(documents).length === 0;
}

/** After an upload the selector jumps to the next missing type, or "other" when complete. */
export function nextDocumentType(
  documents: readonly Pick<BookingDocument, "type">[],
): DocumentType {
  return missingDocumentTypes(documents)[0] ?? "other";
}

export const MAX_DOCUMENT_BYTES = 10 * 1_048_576;
export const MAX_DOCUMENTS_PER_UPLOAD = 10;

/**
 * Storage key for a document. Built on the server from ids it trusts, never from the client;
 * the file name is not part of it.
 */
export function documentStorageKey(propertyId: string, bookingId: string, documentId: string) {
  return `properties/${propertyId}/bookings/${bookingId}/${documentId}`;
}

/**
 * Where the browser uploads a document before it's checked. Only after the bytes pass the
 * check is the object copied to `documentStorageKey`, so a signed PUT reused later can't
 * change a saved document, and abandoned uploads stay under a prefix a bucket lifecycle rule
 * can expire.
 */
export const PENDING_UPLOAD_PREFIX = "pending/";

export function pendingUploadKey(propertyId: string, bookingId: string, documentId: string) {
  return PENDING_UPLOAD_PREFIX + documentStorageKey(propertyId, bookingId, documentId);
}

/** Bytes needed by `detectContentType`. */
export const SNIFF_BYTES = 8;

/** The real type of a file from its first bytes (magic numbers), or null if not accepted. */
export function detectContentType(head: Uint8Array): DocumentContentType | null {
  const starts = (...bytes: number[]) => bytes.every((b, i) => head[i] === b);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"; // %PDF-
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  return null;
}

/** `Content-Disposition` that shows the file in the browser with its original (UTF-8) name. */
export function inlineContentDisposition(fileName: string) {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

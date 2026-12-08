import { z } from "zod";

import {
  documentContentTypeSchema,
  documentTypeSchema,
  type BookingDocument,
  type DocumentContentType,
  type DocumentType,
} from "./model";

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

/** What the browser declares before uploading; the server re-checks the stored bytes. */
export const documentUploadSchema = z.object({
  type: documentTypeSchema,
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(200)
    // No path separators or control characters: it's only shown and used as a download name.
    .refine((name) => !/[\\/\u0000-\u001f\u007f]/.test(name), "Nombre de archivo inválido."),
  size: z
    .int()
    .min(1, "El archivo está vacío.")
    .max(MAX_DOCUMENT_BYTES, "Cada archivo puede pesar hasta 10 MB."),
  contentType: documentContentTypeSchema,
});
export type DocumentUpload = z.infer<typeof documentUploadSchema>;

export const documentUploadsSchema = z
  .array(documentUploadSchema)
  .min(1)
  .max(
    MAX_DOCUMENTS_PER_UPLOAD,
    `Subí hasta ${String(MAX_DOCUMENTS_PER_UPLOAD)} archivos por vez.`,
  );

/**
 * Storage key for a document. Built on the server from ids it trusts, never from the client;
 * the file name is not part of it.
 */
export function documentStorageKey(propertyId: string, bookingId: string, documentId: string) {
  return `properties/${propertyId}/bookings/${bookingId}/${documentId}`;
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

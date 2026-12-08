import type { BookingDocument, DocumentType } from "./model";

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

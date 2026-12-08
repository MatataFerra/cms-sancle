/**
 * The fixed lists of the domain, kept apart from the zod schemas in ./model so client screens
 * can import them without pulling zod into the browser bundle.
 */
export const BOOKING_STATUSES = ["confirmed", "deposit_pending", "owner_use"] as const;

export const MAX_GUESTS = 8;

export const DOCUMENT_TYPES = ["id_card", "contract", "deposit_receipt", "other"] as const;

export const ACCEPTED_DOCUMENT_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

export const EXPENSE_CATEGORIES = [
  "damage",
  "maintenance",
  "cleaning",
  "utilities",
  "issue",
  "other",
] as const;

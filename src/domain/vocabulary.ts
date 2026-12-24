/**
 * The fixed lists of the domain, kept apart from the zod schemas in ./model so client screens
 * can import them without pulling zod into the browser bundle.
 */
export const BOOKING_STATUSES = ["confirmed", "deposit_pending", "owner_use"] as const;

/** Schema-level cap; each property sets its own lower limit (property-settings.ts). */
export const MAX_GUESTS = 30;

/** Highest amount in pesos a form accepts; money columns are Postgres `integer`. */
export const MAX_AMOUNT = 1_000_000_000;

/** Longest guest or person name accepted. */
export const MAX_NAME_LENGTH = 120;

export const DOCUMENT_TYPES = ["id_card", "contract", "deposit_receipt", "other"] as const;

export const ACCEPTED_DOCUMENT_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

export const EXPENSE_CATEGORIES = [
  "damage",
  "maintenance",
  "plumbing",
  "electricity",
  "cleaning",
  "utilities",
  "issue",
  "other",
] as const;

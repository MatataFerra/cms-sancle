import { z } from "zod";

import { MAX_NAME_LENGTH } from "./model";

/** Blank optional text is stored as null. */
export const emptyToNull = (value: string | null) =>
  value === null || value === "" ? null : value;

// Accepts "" or null so already-parsed input (client → server action) parses again.
export const optionalTrimmed = z.string().trim().max(200).nullable().transform(emptyToNull);

// Trimmed first: pasted or autofilled emails often carry a trailing space.
export const optionalEmail = z
  .string()
  .trim()
  .pipe(z.union([z.literal(""), z.email("El email no es válido.")]))
  .nullable()
  .transform(emptyToNull);

/** What the contact card's edit form sends (spec: editar contactos). */
export const contactInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Falta el nombre.")
    .max(MAX_NAME_LENGTH, "El nombre es muy largo."),
  phone: optionalTrimmed,
  email: optionalEmail,
  city: optionalTrimmed,
});

export type ContactInput = z.infer<typeof contactInputSchema>;

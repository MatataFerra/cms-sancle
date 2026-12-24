import { z } from "zod";

import { plainDateSchema } from "@/lib/date-schemas";
import { parsePlainDate } from "@/lib/dates";

import { BOOKING_COLOR_IDS } from "./colors";
import { CURRENCIES } from "./property-settings";
import {
  ACCEPTED_DOCUMENT_MIME_TYPES,
  BOOKING_STATUSES,
  DOCUMENT_TYPES,
  EXPENSE_CATEGORIES,
  MAX_AMOUNT,
  MAX_GUESTS,
  MAX_NAME_LENGTH,
} from "./vocabulary";

export {
  ACCEPTED_DOCUMENT_MIME_TYPES,
  BOOKING_STATUSES,
  DOCUMENT_TYPES,
  EXPENSE_CATEGORIES,
  MAX_AMOUNT,
  MAX_GUESTS,
  MAX_NAME_LENGTH,
};

/** Entities (spec §2, translated per docs/GLOSSARY.md). Money is integer ARS. */

const id = z.string().min(1);
const money = z.int().min(0);
const optionalText = z.string().trim().max(500).nullable();

export const bookingStatusSchema = z.enum(BOOKING_STATUSES);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const bookingColorSchema = z.enum(BOOKING_COLOR_IDS);

export const bookingSchema = z
  .object({
    id,
    propertyId: id,
    /** Visible correlative per property, e.g. "#0425"; null for owner use. */
    code: z.string().nullable(),
    /** Null only for owner use. */
    contactId: id.nullable(),
    checkIn: plainDateSchema,
    checkOut: plainDateSchema,
    guests: z.int().min(1).max(MAX_GUESTS),
    status: bookingStatusSchema,
    nightlyRate: money,
    customTotal: money.nullable(),
    deposit: money,
    /** Ignored for owner use. */
    color: bookingColorSchema,
    notes: optionalText,
  })
  .refine((b) => b.checkOut > b.checkIn, {
    error: "La salida tiene que ser después de la entrada.",
    path: ["checkOut"],
  })
  .refine((b) => (b.status === "owner_use") === (b.contactId === null), {
    error: "Solo el uso propio va sin huésped.",
    path: ["contactId"],
  });
export type Booking = z.infer<typeof bookingSchema>;

export const contactSchema = z.object({
  id,
  /** The owner's agenda, shared by all their properties. */
  addressBookId: id,
  name: z.string().trim().min(1),
  phone: optionalText,
  email: z.email().nullable(),
  city: optionalText,
  createdAt: z.iso.datetime(),
});
export type Contact = z.infer<typeof contactSchema>;

export const documentTypeSchema = z.enum(DOCUMENT_TYPES);
export type DocumentType = z.infer<typeof documentTypeSchema>;

export const documentContentTypeSchema = z.enum(ACCEPTED_DOCUMENT_MIME_TYPES);
export type DocumentContentType = z.infer<typeof documentContentTypeSchema>;

export const bookingDocumentSchema = z.object({
  id,
  bookingId: id,
  type: documentTypeSchema,
  fileName: z.string().min(1),
  size: z.int().min(0),
  contentType: documentContentTypeSchema,
  storageKey: z.string().min(1),
  uploadedAt: z.iso.datetime(),
});
export type BookingDocument = z.infer<typeof bookingDocumentSchema>;

/**
 * Money received for a booking's balance (after the deposit). The deposit itself is not a
 * payment row: a "confirmed" booking has its deposit collected (spec §4.2).
 */
export const paymentSchema = z.object({
  id,
  bookingId: id,
  amount: z.int().min(1),
  paidOn: plainDateSchema,
});
export type Payment = z.infer<typeof paymentSchema>;

export const paymentInputSchema = z.object({
  amount: z
    .int("Monto: ingresá un número en pesos, sin decimales.")
    .min(1, "El monto tiene que ser mayor a cero."),
  paidOn: plainDateSchema,
});
export type PaymentInput = z.infer<typeof paymentInputSchema>;

export const expenseCategorySchema = z.enum(EXPENSE_CATEGORIES);
export type ExpenseCategory = z.infer<typeof expenseCategorySchema>;

export const expenseSchema = z.object({
  id,
  propertyId: id,
  date: plainDateSchema,
  category: expenseCategorySchema,
  description: z.string().trim().min(1),
  /** May be 0: an issue logged before it has a cost. */
  amount: money,
  chargedToGuest: z.boolean(),
  pending: z.boolean(),
});
export type Expense = z.infer<typeof expenseSchema>;

/** Something arranged for a day at the house: a repair visit, a meeting. */
export const houseEventSchema = z.object({
  id,
  propertyId: id,
  date: plainDateSchema,
  /** "HH:MM". The form requires it; null only in test events from before it did. */
  time: z.string().nullable(),
  title: z.string().trim().min(1),
  notes: optionalText,
  done: z.boolean(),
  /** What it's expected to cost, or null when it costs nothing. Not part of the finances. */
  plannedExpense: z
    .object({ category: expenseCategorySchema, estimate: money.nullable() })
    .nullable(),
  /** The expense it became, once registered. */
  expenseId: id.nullable(),
});
export type HouseEvent = z.infer<typeof houseEventSchema>;

export const houseEventInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Contá brevemente qué va a pasar.")
    .max(120, "Es muy largo: dejá el resto para la nota."),
  date: z
    .string()
    .refine((value) => parsePlainDate(value) !== null, "Elegí un día.")
    .pipe(plainDateSchema),
  /** A half-filled time field ("11:00" without a. m./p. m.) arrives empty, so it has to be told. */
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Completá el horario, con a. m. o p. m. si aparece."),
  notes: z.string().trim().max(500, "La nota es muy larga.").nullable(),
  plannedExpense: z
    .object({
      category: expenseCategorySchema,
      estimate: z.int().min(0).max(MAX_AMOUNT, "El monto es demasiado grande.").nullable(),
    })
    .nullable(),
});
/** What the form sends; the server checks it. */
export type HouseEventInput = z.input<typeof houseEventInputSchema>;

/** What an event ended up costing. */
export const eventExpenseInputSchema = z.object({
  amount: z
    .int("Ingresá cuánto salió.")
    .min(1, "Ingresá cuánto salió.")
    .max(MAX_AMOUNT, "El monto es demasiado grande."),
  category: expenseCategorySchema,
  date: z
    .string()
    .refine((value) => parsePlainDate(value) !== null, "Elegí un día.")
    .pipe(plainDateSchema),
  chargedToGuest: z.boolean(),
});
export type EventExpenseInput = z.input<typeof eventExpenseInputSchema>;

export const propertySchema = z.object({
  id,
  /** URL segment: /propiedades/[slug]. */
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(1),
  description: optionalText,
  addressBookId: id,
  /** Null when the owner hasn't added a photo. */
  photoId: id.nullable(),
  currency: z.enum(CURRENCIES),
  checkInTime: z.string(),
  checkOutTime: z.string(),
  maxGuests: z.int().min(1).max(MAX_GUESTS),
  suggestedNightlyRate: money.nullable(),
  seasonStartMonth: z.int().min(1).max(12),
  seasonEndMonth: z.int().min(1).max(12),
});
export type Property = z.infer<typeof propertySchema>;

export const memberSchema = z.object({
  propertyId: id,
  userId: id,
  role: z.enum(["owner", "admin"]),
});
export type Member = z.infer<typeof memberSchema>;

export const expenseInputSchema = z.object({
  date: plainDateSchema,
  category: expenseCategorySchema,
  description: z
    .string()
    .trim()
    .min(1, "Contá brevemente qué pasó o qué se pagó.")
    .max(500, "La descripción es muy larga."),
  amount: z
    .int("Monto: ingresá un número en pesos, sin decimales.")
    .min(0, "El monto no puede ser negativo.")
    .max(MAX_AMOUNT, "El monto es demasiado grande."),
  chargedToGuest: z.boolean(),
  pending: z.boolean(),
});
export type ExpenseInput = z.infer<typeof expenseInputSchema>;

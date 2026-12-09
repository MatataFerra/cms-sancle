import { z } from "zod";

import { plainDateSchema } from "@/lib/date-schemas";

import { findOverlap, isGuestBooking, nextBookingCode } from "./booking";

export { adjacentStays } from "./booking";
import { findContactByName } from "./contacts";
import {
  bookingColorSchema,
  MAX_AMOUNT,
  MAX_GUESTS,
  MAX_NAME_LENGTH,
  type Booking,
  type Contact,
} from "./model";

/** Form payload shared by the booking form (client) and the save command (server later). */

/** Blank optional text is stored as null. */
const emptyToNull = (value: string | null) => (value === null || value === "" ? null : value);

const amount = (label: string) =>
  z
    .int(`${label}: ingresá un monto en pesos, sin decimales.`)
    .min(0, `${label}: no puede ser negativo.`)
    .max(MAX_AMOUNT, `${label}: el monto es demasiado grande.`);

// Accepts "" or null so already-parsed input (client → server action) parses again.
const optionalTrimmed = z.string().trim().max(200).nullable().transform(emptyToNull);

const common = {
  checkIn: plainDateSchema,
  checkOut: plainDateSchema,
  guests: z
    .int("Personas: ingresá un número.")
    .min(1, "Tiene que haber al menos una persona.")
    .max(MAX_GUESTS, `El máximo es de ${MAX_GUESTS} personas.`),
  notes: z.string().trim().max(500).nullable().transform(emptyToNull),
};

const guestBookingInput = z.object({
  ...common,
  status: z.enum(["confirmed", "deposit_pending"]),
  guestName: z
    .string()
    .trim()
    .min(1, "Falta el nombre del huésped titular.")
    .max(MAX_NAME_LENGTH, "El nombre es muy largo."),
  phone: optionalTrimmed,
  email: z
    .union([z.literal(""), z.email("El email no es válido.")])
    .nullable()
    .transform(emptyToNull),
  nightlyRate: amount("Precio por noche"),
  deposit: amount("Seña"),
  customTotal: amount("Total acordado").nullable(),
  color: bookingColorSchema,
});

const ownerUseInput = z.object({ ...common, status: z.literal("owner_use") });

export const bookingInputSchema = z
  .discriminatedUnion("status", [guestBookingInput, ownerUseInput])
  .refine((input) => input.checkOut > input.checkIn, {
    error: "La salida tiene que ser después de la entrada.",
    path: ["checkOut"],
  });

export type BookingInput = z.infer<typeof bookingInputSchema>;
export type BookingFormValues = z.input<typeof bookingInputSchema>;

export type BookingSaveError =
  | { kind: "overlap"; with: Booking }
  | { kind: "not_found" }
  | { kind: "too_many_guests"; max: number };

export type BookingSavePlan = {
  booking: Booking;
  /** Contact to insert or replace (returning guest with refreshed phone/email, or a new one). */
  contact: Contact | null;
};

/**
 * Decides what saving a booking means (spec §4.1, §4.5): rejects overlaps, links or creates
 * the contact by name and assigns the visible code. Pure — callers persist the plan.
 */
export function planBookingSave(args: {
  input: BookingInput;
  propertyId: string;
  /** The property's agenda: new guests are added there. */
  addressBookId: string;
  /** Present when editing. */
  bookingId?: string;
  bookings: readonly Booking[];
  contacts: readonly Contact[];
  newId: () => string;
  now: Date;
  /** The property's own limit (property settings); the schema only caps it globally. */
  maxGuests?: number;
}): { ok: true; plan: BookingSavePlan } | { ok: false; error: BookingSaveError } {
  const { input, propertyId, addressBookId, bookingId, bookings, contacts, newId, now } = args;
  if (args.maxGuests !== undefined && input.guests > args.maxGuests) {
    return { ok: false, error: { kind: "too_many_guests", max: args.maxGuests } };
  }
  const existing = bookingId ? bookings.find((b) => b.id === bookingId) : undefined;
  if (bookingId && !existing) return { ok: false, error: { kind: "not_found" } };

  const clash = findOverlap({ id: bookingId, ...input }, bookings);
  if (clash) return { ok: false, error: { kind: "overlap", with: clash } };

  const id = existing?.id ?? newId();
  const stay = {
    id,
    propertyId,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    guests: input.guests,
    notes: input.notes,
  };

  if (input.status === "owner_use") {
    return {
      ok: true,
      plan: {
        contact: null,
        booking: {
          ...stay,
          status: "owner_use",
          code: null,
          contactId: null,
          nightlyRate: 0,
          customTotal: null,
          deposit: 0,
          color: existing?.color ?? "sea",
        },
      },
    };
  }

  const match = findContactByName(contacts, input.guestName);
  const contact: Contact = match
    ? { ...match, phone: input.phone ?? match.phone, email: input.email ?? match.email }
    : {
        id: newId(),
        addressBookId,
        name: input.guestName,
        phone: input.phone,
        email: input.email,
        city: null,
        createdAt: now.toISOString(),
      };

  const keepsCode = existing && isGuestBooking(existing) && existing.code;
  return {
    ok: true,
    plan: {
      contact,
      booking: {
        ...stay,
        status: input.status,
        code: keepsCode ? existing.code : nextBookingCode(bookings.map((b) => b.code)),
        contactId: contact.id,
        nightlyRate: input.nightlyRate,
        customTotal: input.customTotal,
        deposit: input.deposit,
        color: input.color,
      },
    },
  };
}

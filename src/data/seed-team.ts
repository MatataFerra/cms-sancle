import { DEFAULT_PROPERTY_SETTINGS } from "@/domain/property-settings";
import {
  bookingSchema,
  contactSchema,
  expenseSchema,
  paymentSchema,
  type Booking,
  type Contact,
  type Expense,
  type Payment,
  type Property,
} from "@/domain/model";

import { SEED_PROPERTY_ID } from "./seed";

/**
 * Development sample data for the team views (not part of the spec §8 fixtures, so domain
 * tests keep their numbers):
 * - Rocío owns "Cabaña Pinamar" and you are its administrator: mixed roles in one account.
 * - Lucas administers only the Dúplex: sign in as him to see the app as a one-house admin.
 * Their emails use the reserved `.invalid` domain, so nothing can ever be sent to them.
 */

export const SAMPLE_OWNER = {
  id: "sample-user-rocio",
  name: "Rocío Méndez",
  email: "rocio.mendez@ejemplo.invalid",
} as const;

export const SAMPLE_ADMIN = {
  id: "sample-user-lucas",
  name: "Lucas Ferreyra",
  email: "lucas.ferreyra@ejemplo.invalid",
  /** Development only: lets "Entrar como Lucas" sign in. */
  password: "lucas-de-ejemplo-123",
} as const;

export const ADMIN_PROPERTY_ID = "property-cabana-pinamar";

export const adminProperty: Property = {
  id: ADMIN_PROPERTY_ID,
  slug: "cabana-pinamar",
  name: "Cabaña Pinamar",
  description: "Entre pinos, a cuatro cuadras del mar · de Rocío Méndez",
  photoId: null,
  ...DEFAULT_PROPERTY_SETTINGS,
  addressBookId: SAMPLE_OWNER.id,
};

/** Who belongs where (userId "you" is replaced by the signed-in user). */
export const teamMembers = [
  { propertyId: ADMIN_PROPERTY_ID, userId: SAMPLE_OWNER.id, role: "owner" },
  { propertyId: ADMIN_PROPERTY_ID, userId: "you", role: "admin" },
  { propertyId: SEED_PROPERTY_ID, userId: SAMPLE_ADMIN.id, role: "admin" },
] as const;

const CREATED = "2026-11-15T12:00:00.000Z";

export const adminContacts: Contact[] = [
  ["contact-ruiz", "Mariana Ruiz", "+54 9 11 5555-0211", "mruiz@ejemplo.com", "Pilar"],
  ["contact-sosa", "Diego Sosa", "+54 9 351 555-0288", null, "Córdoba"],
  ["contact-acosta", "Sergio Acosta", "+54 9 11 5555-0255", "sacosta@ejemplo.com", "Lanús"],
].map(([id, name, phone, email, city]) =>
  contactSchema.parse({
    id,
    addressBookId: SAMPLE_OWNER.id,
    name,
    phone,
    email,
    city,
    createdAt: CREATED,
  }),
);

const stay = (
  fields: Omit<Booking, "propertyId" | "checkIn" | "checkOut" | "customTotal" | "notes"> & {
    checkIn: string;
    checkOut: string;
    notes?: string;
  },
): Booking =>
  bookingSchema.parse({
    propertyId: ADMIN_PROPERTY_ID,
    customTotal: null,
    notes: null,
    ...fields,
  });

/** Someone is staying now (early December), so "Hoy" and the tide have something to show. */
export const adminBookings: Booking[] = [
  stay({
    id: "booking-ruiz",
    code: "#0101",
    contactId: "contact-ruiz",
    checkIn: "2026-12-05",
    checkOut: "2026-12-12",
    guests: 3,
    status: "confirmed",
    nightlyRate: 85_000,
    deposit: 85_000,
    color: "ocean",
    notes: "Llegan con un bebé: dejar la cuna armada.",
  }),
  stay({
    id: "booking-sosa",
    code: "#0102",
    contactId: "contact-sosa",
    checkIn: "2026-12-20",
    checkOut: "2026-12-27",
    guests: 2,
    status: "deposit_pending",
    nightlyRate: 95_000,
    deposit: 95_000,
    color: "olive",
  }),
  stay({
    id: "booking-cabana-owner",
    code: null,
    contactId: null,
    checkIn: "2027-01-02",
    checkOut: "2027-01-09",
    guests: 4,
    status: "owner_use",
    nightlyRate: 0,
    deposit: 0,
    color: "sea",
  }),
  stay({
    id: "booking-acosta",
    code: "#0103",
    contactId: "contact-acosta",
    checkIn: "2027-01-15",
    checkOut: "2027-01-25",
    guests: 5,
    status: "confirmed",
    nightlyRate: 110_000,
    deposit: 220_000,
    color: "sky",
  }),
];

export const adminPayments: Payment[] = [
  paymentSchema.parse({
    id: "payment-ruiz",
    bookingId: "booking-ruiz",
    amount: 300_000,
    paidOn: "2026-12-05",
  }),
];

export const adminExpenses: Expense[] = [
  ["expense-cabana-1", "2026-12-06", "maintenance", "Cambio de garrafa", 28_000, false, false],
  ["expense-cabana-2", "2026-12-07", "issue", "La bomba de agua hace ruido", 0, false, true],
].map(([id, date, category, description, amount, chargedToGuest, pending]) =>
  expenseSchema.parse({
    id,
    propertyId: ADMIN_PROPERTY_ID,
    date,
    category,
    description,
    amount,
    chargedToGuest,
    pending,
  }),
);

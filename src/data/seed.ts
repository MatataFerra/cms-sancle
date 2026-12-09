import { DEFAULT_PROPERTY_SETTINGS } from "@/domain/property-settings";
import {
  bookingDocumentSchema,
  paymentSchema,
  bookingSchema,
  contactSchema,
  expenseSchema,
  type Booking,
  type BookingDocument,
  type Contact,
  type DocumentType,
  type Expense,
  type Member,
  type Payment,
  type Property,
} from "@/domain/model";

/**
 * Sample data from spec §8 (today = 2026-12-07). Used as domain-test fixtures and,
 * in stage 3, to seed the local store. Ids are readable on purpose; new records get UUID v7.
 */

export const SEED_PROPERTY_ID = "property-duplex-san-clemente";
export const SECOND_PROPERTY_ID = "property-casa-mar-de-ajo";

/** Simulated signed-in user until better-auth lands (stage 4). */
export const SEED_USER = {
  id: "user-matias",
  name: "Matias",
  email: "matias@ejemplo.com",
} as const;

export const seedProperties: Property[] = [
  {
    id: SEED_PROPERTY_ID,
    slug: "duplex-san-clemente",
    name: "Dúplex San Clemente",
    description: "Reservas, gastos, contactos y documentación · temporada 2026–27",
    photoId: null,
    ...DEFAULT_PROPERTY_SETTINGS,
    addressBookId: SEED_USER.id,
  },
  {
    id: SECOND_PROPERTY_ID,
    slug: "casa-mar-de-ajo",
    name: "Casa Mar de Ajó",
    description: "Reservas, gastos, contactos y documentación",
    photoId: null,
    ...DEFAULT_PROPERTY_SETTINGS,
    addressBookId: SEED_USER.id,
  },
];

export const seedMembers: Member[] = seedProperties.map((property) => ({
  propertyId: property.id,
  userId: SEED_USER.id,
  role: "owner",
}));
const P = SEED_PROPERTY_ID;
const CREATED = "2026-11-01T12:00:00.000Z";

const contactRows = [
  ["contact-molina", "Andrés Molina", "+54 9 11 5555-0101", "andres.molina@ejemplo.com", "CABA"],
  ["contact-gomez", "Pablo Gómez", "+54 9 221 555-0144", "pgomez@ejemplo.com", "La Plata"],
  ["contact-fernandez", "Lucía Fernández", "+54 9 11 5555-0177", "lucia.f@ejemplo.com", "Quilmes"],
  ["contact-rossi", "Martín Rossi", "+54 9 341 555-0190", "mrossi@ejemplo.com", "Rosario"],
  ["contact-benitez", "Carla Benítez", "+54 9 11 5555-0123", "carla.b@ejemplo.com", "CABA"],
  ["contact-paz", "Sofía Paz", "+54 9 223 555-0166", "sofipaz@ejemplo.com", "Mar del Plata"],
] as const;

export const seedContacts: Contact[] = contactRows.map(([id, name, phone, email, city]) =>
  contactSchema.parse({
    id,
    addressBookId: SEED_USER.id,
    name,
    phone,
    email,
    city,
    createdAt: CREATED,
  }),
);

const booking = (
  fields: Omit<Booking, "propertyId" | "checkIn" | "checkOut"> & {
    checkIn: string;
    checkOut: string;
  },
): Booking => bookingSchema.parse({ propertyId: P, ...fields });

export const seedBookings: Booking[] = [
  booking({
    id: "booking-gomez-2026",
    code: "#0301",
    contactId: "contact-gomez",
    checkIn: "2026-01-05",
    checkOut: "2026-01-12",
    guests: 4,
    status: "confirmed",
    nightlyRate: 70_000,
    customTotal: null,
    deposit: 200_000,
    color: "ocean",
    notes: null,
  }),
  booking({
    id: "booking-fernandez-2026",
    code: "#0322",
    contactId: "contact-fernandez",
    checkIn: "2026-02-14",
    checkOut: "2026-02-18",
    guests: 2,
    status: "confirmed",
    nightlyRate: 75_000,
    customTotal: null,
    deposit: 150_000,
    color: "raspberry",
    notes: "Fin de semana largo de carnaval.",
  }),
  booking({
    id: "booking-molina",
    code: "#0412",
    contactId: "contact-molina",
    checkIn: "2026-12-12",
    checkOut: "2026-12-15",
    guests: 2,
    status: "confirmed",
    nightlyRate: 60_000,
    customTotal: null,
    deposit: 90_000,
    color: "olive",
    notes: "Llegan en auto, necesitan la cochera.",
  }),
  booking({
    id: "booking-gomez",
    code: "#0418",
    contactId: "contact-gomez",
    checkIn: "2026-12-26",
    checkOut: "2027-01-02",
    guests: 4,
    status: "confirmed",
    nightlyRate: 90_000,
    customTotal: null,
    deposit: 250_000,
    color: "ocean",
    notes: "Dos chicos de 6 y 9 años. Piden cuna para el cuarto de arriba.",
  }),
  booking({
    id: "booking-fernandez",
    code: "#0421",
    contactId: "contact-fernandez",
    checkIn: "2027-01-03",
    checkOut: "2027-01-10",
    guests: 2,
    status: "confirmed",
    nightlyRate: 100_000,
    customTotal: null,
    deposit: 280_000,
    color: "raspberry",
    notes: null,
  }),
  booking({
    id: "booking-owner-use",
    code: null,
    contactId: null,
    checkIn: "2027-01-10",
    checkOut: "2027-01-14",
    guests: 3,
    status: "owner_use",
    nightlyRate: 0,
    customTotal: null,
    deposit: 0,
    color: "sea",
    notes: "Mantenimiento: revisar termotanque y pintar la baranda del balcón.",
  }),
  booking({
    id: "booking-rossi",
    code: "#0425",
    contactId: "contact-rossi",
    checkIn: "2027-01-14",
    checkOut: "2027-01-21",
    guests: 5,
    status: "deposit_pending",
    nightlyRate: 110_000,
    customTotal: 720_000,
    deposit: 300_000,
    color: "lifeguard",
    notes: "Descuento por semana completa. Confirma la seña esta semana.",
  }),
  booking({
    id: "booking-benitez",
    code: "#0427",
    contactId: "contact-benitez",
    checkIn: "2027-01-24",
    checkOut: "2027-01-31",
    guests: 3,
    status: "confirmed",
    nightlyRate: 105_000,
    customTotal: null,
    deposit: 300_000,
    color: "plum",
    notes: "Viajan con un perro chico.",
  }),
  booking({
    id: "booking-paz",
    code: "#0430",
    contactId: "contact-paz",
    checkIn: "2027-01-31",
    checkOut: "2027-02-07",
    guests: 6,
    status: "deposit_pending",
    nightlyRate: 120_000,
    customTotal: null,
    deposit: 340_000,
    color: "sand",
    notes: null,
  }),
];

const expense = (
  id: string,
  date: string,
  category: Expense["category"],
  description: string,
  amount: number,
  flags: { chargedToGuest?: boolean; pending?: boolean } = {},
): Expense =>
  expenseSchema.parse({
    id,
    propertyId: P,
    date,
    category,
    description,
    amount,
    chargedToGuest: flags.chargedToGuest ?? false,
    pending: flags.pending ?? false,
  });

export const seedExpenses: Expense[] = [
  expense("expense-01", "2026-12-02", "maintenance", "Service del termotanque", 45_000),
  expense("expense-02", "2026-12-15", "cleaning", "Limpieza de salida", 25_000),
  expense("expense-03", "2027-01-02", "cleaning", "Limpieza de salida", 25_000),
  expense("expense-04", "2027-01-08", "damage", "Se rompió una reposera del balcón", 38_000, {
    pending: true,
  }),
  expense("expense-05", "2027-01-10", "cleaning", "Limpieza de recambio", 25_000),
  expense("expense-06", "2027-01-12", "maintenance", "Pintura de la baranda del balcón", 62_000),
  expense("expense-07", "2027-01-18", "damage", "Vaso de la licuadora roto", 15_000, {
    chargedToGuest: true,
  }),
  expense("expense-08", "2027-01-20", "utilities", "Factura de luz", 54_000),
  expense(
    "expense-09",
    "2027-01-27",
    "issue",
    "Pérdida de agua en el baño de arriba: llamar al plomero",
    0,
    { pending: true },
  ),
  expense("expense-10", "2027-01-31", "cleaning", "Limpieza de recambio", 25_000),
];

const MB = 1_048_576;
const fileFor = (
  bookingId: string,
  type: DocumentType,
  fileName: string,
  megabytes: number,
  uploadedAt: string,
): BookingDocument =>
  bookingDocumentSchema.parse({
    id: `document-${bookingId}-${type}`,
    bookingId,
    type,
    fileName,
    size: Math.round(megabytes * MB),
    contentType: fileName.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg",
    // Sample documents have no stored file; opening one says so.
    storageKey: `local/${bookingId}/${fileName}`,
    uploadedAt,
  });

const allThree = (bookingId: string, surname: string, uploadedAt: string) => [
  fileFor(bookingId, "id_card", `DNI_${surname}.jpg`, 1.3, uploadedAt),
  fileFor(bookingId, "contract", `Contrato_${surname}.pdf`, 0.4, uploadedAt),
  fileFor(bookingId, "deposit_receipt", `Sena_${surname}.pdf`, 0.2, uploadedAt),
];

/** Fernández (Jan 2027) lacks the contract, Rossi only has the ID, Paz has nothing yet. */
export const seedDocuments: BookingDocument[] = [
  ...allThree("booking-gomez-2026", "Gomez", "2025-12-20T12:00:00.000Z"),
  ...allThree("booking-fernandez-2026", "Fernandez", "2026-02-02T12:00:00.000Z"),
  ...allThree("booking-molina", "Molina", "2026-11-28T12:00:00.000Z"),
  ...allThree("booking-gomez", "Gomez", "2026-12-02T12:00:00.000Z"),
  ...allThree("booking-benitez", "Benitez", "2026-12-03T12:00:00.000Z"),
  fileFor("booking-fernandez", "id_card", "DNI_Fernandez.pdf", 0.9, "2026-12-04T12:00:00.000Z"),
  fileFor(
    "booking-fernandez",
    "deposit_receipt",
    "Seña_Fernandez.jpg",
    0.7,
    "2026-12-05T12:00:00.000Z",
  ),
  fileFor("booking-rossi", "id_card", "DNI_Rossi.jpg", 1.8, "2026-12-06T12:00:00.000Z"),
];

/** Past seasons were collected in full at check-in; this season only has deposits so far. */
export const seedPayments: Payment[] = [
  // Gómez 2026: 7 × 70.000 − 200.000 deposit.
  {
    id: "payment-gomez-2026",
    bookingId: "booking-gomez-2026",
    amount: 290_000,
    paidOn: "2026-01-05",
  },
  // Fernández 2026: 4 × 75.000 − 150.000 deposit.
  {
    id: "payment-fernandez-2026",
    bookingId: "booking-fernandez-2026",
    amount: 150_000,
    paidOn: "2026-02-14",
  },
].map((p) => paymentSchema.parse(p));

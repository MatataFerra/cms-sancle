import {
  bookingSchema,
  contactSchema,
  expenseSchema,
  type Booking,
  type Contact,
  type Expense,
} from "@/domain/model";

/**
 * Sample data from spec §8 (today = 2026-12-07). Used as domain-test fixtures and,
 * in stage 3, to seed the local store. Ids are readable on purpose; new records get UUID v7.
 */

export const SEED_PROPERTY_ID = "property-duplex-san-clemente";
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
  contactSchema.parse({ id, propertyId: P, name, phone, email, city, createdAt: CREATED }),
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

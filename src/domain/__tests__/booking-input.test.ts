import { describe, expect, it } from "vitest";

import { seedBookings, seedContacts, SEED_PROPERTY_ID, SEED_USER } from "@/data/seed";

import {
  adjacentStays,
  bookingInputSchema,
  planBookingSave,
  type BookingFormValues,
} from "../booking-input";
import { date } from "./test-utils";

const guestForm = (overrides: Partial<BookingFormValues> = {}): BookingFormValues => ({
  status: "confirmed",
  guestName: "Juan Pérez",
  phone: "",
  email: "",
  checkIn: "2027-02-10",
  checkOut: "2027-02-14",
  guests: 2,
  nightlyRate: 100_000,
  deposit: 100_000,
  customTotal: null,
  color: "sky",
  notes: "",
  ...overrides,
});

let counter = 0;
const plan = (values: BookingFormValues, bookingId?: string, maxGuests?: number) =>
  planBookingSave({
    input: bookingInputSchema.parse(values),
    propertyId: SEED_PROPERTY_ID,
    addressBookId: SEED_USER.id,
    bookingId,
    bookings: seedBookings,
    contacts: seedContacts,
    newId: () => `new-${String(++counter)}`,
    now: new Date("2026-12-07T15:00:00Z"),
    maxGuests,
  });

describe("bookingInputSchema", () => {
  it("requires the guest name for guest bookings", () => {
    const result = bookingInputSchema.safeParse(guestForm({ guestName: "  " }));
    expect(result.error?.issues[0]?.message).toBe("Falta el nombre del huésped titular.");
  });

  it("requires check-out after check-in", () => {
    const result = bookingInputSchema.safeParse(guestForm({ checkOut: "2027-02-10" }));
    expect(result.error?.issues[0]?.message).toBe("La salida tiene que ser después de la entrada.");
  });

  it("needs no guest, price or deposit for owner use", () => {
    const result = bookingInputSchema.safeParse({
      status: "owner_use",
      checkIn: "2027-03-01",
      checkOut: "2027-03-05",
      guests: 2,
      notes: "",
    });
    expect(result.success).toBe(true);
  });

  it("turns empty optional fields into null", () => {
    const parsed = bookingInputSchema.parse(guestForm());
    expect(parsed).toMatchObject({ phone: null, email: null, notes: null });
  });
});

describe("planBookingSave", () => {
  it("rejects more guests than the property allows", () => {
    expect(plan(guestForm({ guests: 5 }), undefined, 4)).toEqual({
      ok: false,
      error: { kind: "too_many_guests", max: 4 },
    });
    expect(plan(guestForm({ guests: 4 }), undefined, 4).ok).toBe(true);
  });

  it("creates a contact and the next code for a new guest", () => {
    const result = plan(guestForm());
    expect(result.ok && result.plan.contact).toMatchObject({
      name: "Juan Pérez",
      addressBookId: SEED_USER.id,
    });
    expect(result.ok && result.plan.booking.code).toBe("#0431");
  });

  it("links a returning guest by name and refreshes their phone", () => {
    const result = plan(guestForm({ guestName: "pablo gómez", phone: "+54 9 221 000-0000" }));
    expect(result.ok && result.plan.contact).toMatchObject({
      id: "contact-gomez",
      phone: "+54 9 221 000-0000",
      email: "pgomez@ejemplo.com",
    });
  });

  it("rejects overlaps but allows same-day turnover", () => {
    const clash = plan(guestForm({ checkIn: "2027-02-05", checkOut: "2027-02-08" }));
    expect(!clash.ok && clash.error).toMatchObject({
      kind: "overlap",
      with: { id: "booking-paz" },
    });

    const turnover = plan(guestForm({ checkIn: "2027-02-07", checkOut: "2027-02-09" }));
    expect(turnover.ok).toBe(true);
  });

  it("keeps the code when editing", () => {
    const result = plan(
      guestForm({ guestName: "Martín Rossi", checkIn: "2027-01-14", checkOut: "2027-01-21" }),
      "booking-rossi",
    );
    expect(result.ok && result.plan.booking).toMatchObject({ id: "booking-rossi", code: "#0425" });
  });

  it("stores owner use without contact, code or price", () => {
    const result = plan({
      status: "owner_use",
      checkIn: "2027-03-01",
      checkOut: "2027-03-05",
      guests: 2,
      notes: "",
    });
    expect(result.ok && result.plan).toMatchObject({
      contact: null,
      booking: { contactId: null, code: null, nightlyRate: 0, deposit: 0 },
    });
  });
});

describe("adjacentStays", () => {
  it("finds who leaves on check-in day and who arrives on check-out day", () => {
    const { before, after } = adjacentStays(
      { id: "booking-owner-use", checkIn: date("2027-01-10"), checkOut: date("2027-01-14") },
      seedBookings,
    );
    expect(before?.id).toBe("booking-fernandez");
    expect(after?.id).toBe("booking-rossi");
  });
});

describe("bookingInputSchema idempotence", () => {
  it("parses its own output again (client validates, server re-validates)", () => {
    const once = bookingInputSchema.parse({
      status: "confirmed",
      guestName: " Ana ",
      phone: "",
      email: "",
      checkIn: "2027-02-01",
      checkOut: "2027-02-03",
      guests: 2,
      nightlyRate: 100_000,
      customTotal: null,
      deposit: 0,
      color: "sea",
      notes: "",
    });
    expect(bookingInputSchema.parse(once)).toEqual(once);
  });
});

import { describe, expect, it } from "vitest";

import { seedBookings } from "@/data/seed";

import {
  bookingBalance,
  bookingTotal,
  customTotalDifference,
  findOverlap,
  nextBookingCode,
  nextCheckIn,
  nights,
  overlaps,
  turnoverOn,
  upcomingStays,
} from "../booking";
import { bookingSchema, type Booking } from "../model";
import { date } from "./test-utils";

const byId = (id: string) => {
  const found = seedBookings.find((b) => b.id === id);
  if (!found) throw new Error(`missing seed booking ${id}`);
  return found;
};

const stay = (checkIn: string, checkOut: string) => ({
  checkIn: date(checkIn),
  checkOut: date(checkOut),
});

describe("prices", () => {
  it("counts nights as check-out minus check-in", () => {
    expect(nights(byId("booking-gomez"))).toBe(7);
  });

  it("multiplies rate by nights", () => {
    expect(bookingTotal(byId("booking-gomez"))).toBe(630_000);
  });

  it("uses the custom total when set", () => {
    const rossi = byId("booking-rossi");
    expect(bookingTotal(rossi)).toBe(720_000);
    expect(customTotalDifference(rossi)).toBe(770_000 - 720_000);
  });

  it("charges nothing for owner use", () => {
    expect(bookingTotal(byId("booking-owner-use"))).toBe(0);
  });

  it("owes the whole total while the deposit is pending", () => {
    expect(bookingBalance(byId("booking-rossi"))).toBe(720_000);
    expect(bookingBalance(byId("booking-gomez"))).toBe(630_000 - 250_000);
  });
});

describe("overlap", () => {
  it("allows checking in the day another checks out (turnover)", () => {
    expect(overlaps(stay("2027-01-10", "2027-01-14"), stay("2027-01-03", "2027-01-10"))).toBe(
      false,
    );
  });

  it("blocks stays that share a night", () => {
    expect(overlaps(stay("2027-01-09", "2027-01-11"), stay("2027-01-03", "2027-01-10"))).toBe(true);
  });

  it("finds the clashing booking and ignores the one being edited", () => {
    const candidate = { id: "new", ...stay("2027-01-20", "2027-01-25") };
    expect(findOverlap(candidate, seedBookings)?.id).toBe("booking-rossi");

    const editingRossi = { id: "booking-rossi", ...stay("2027-01-14", "2027-01-22") };
    expect(findOverlap(editingRossi, seedBookings)).toBeUndefined();
  });
});

describe("turnovers", () => {
  it.each([
    ["2027-01-10", "booking-fernandez", "booking-owner-use"],
    ["2027-01-14", "booking-owner-use", "booking-rossi"],
    ["2027-01-31", "booking-benitez", "booking-paz"],
  ])("detects the turnover on %s", (day, outgoing, incoming) => {
    const turnover = turnoverOn(seedBookings, date(day));
    expect(turnover?.outgoing.id).toBe(outgoing);
    expect(turnover?.incoming.id).toBe(incoming);
  });

  it("returns null when only one side happens", () => {
    expect(turnoverOn(seedBookings, date("2027-01-02"))).toBeNull();
  });
});

describe("upcoming and next arrival", () => {
  const today = date("2026-12-07");

  it("lists guest stays that haven't ended, sorted", () => {
    const ids = upcomingStays(seedBookings, today).map((b) => b.id);
    expect(ids).toEqual([
      "booking-molina",
      "booking-gomez",
      "booking-fernandez",
      "booking-rossi",
      "booking-benitez",
      "booking-paz",
    ]);
  });

  it("finds the next guest check-in", () => {
    expect(nextCheckIn(seedBookings, today)?.id).toBe("booking-molina");
  });
});

describe("nextBookingCode", () => {
  it("continues after the highest code, ignoring owner use", () => {
    expect(nextBookingCode(seedBookings.map((b) => b.code))).toBe("#0431");
  });

  it("starts at #0001 for a new property", () => {
    expect(nextBookingCode([])).toBe("#0001");
  });
});

describe("bookingSchema", () => {
  const base = { ...byId("booking-gomez") } satisfies Booking;

  it("rejects check-out on or before check-in", () => {
    expect(bookingSchema.safeParse({ ...base, checkOut: base.checkIn }).success).toBe(false);
  });

  it("requires a contact for guests and none for owner use", () => {
    expect(bookingSchema.safeParse({ ...base, contactId: null }).success).toBe(false);
    expect(
      bookingSchema.safeParse({ ...base, status: "owner_use", contactId: "contact-gomez" }).success,
    ).toBe(false);
  });

  it("caps guests at the global limit (each property sets its own below it)", () => {
    expect(bookingSchema.safeParse({ ...base, guests: 0 }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...base, guests: 12 }).success).toBe(true);
    expect(bookingSchema.safeParse({ ...base, guests: 31 }).success).toBe(false);
  });
});

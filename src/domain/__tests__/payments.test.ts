import { describe, expect, it } from "vitest";

import { seedBookings } from "@/data/seed";

import type { Booking, Payment } from "../model";
import { amountCollected, amountDue, receivables } from "../payments";
import { date } from "./test-utils";

const byId = (id: string): Booking => {
  const found = seedBookings.find((b) => b.id === id);
  if (!found) throw new Error(id);
  return found;
};
const pay = (bookingId: string, amount: number, paidOn = "2027-01-14"): Payment => ({
  id: `${bookingId}-${String(amount)}`,
  bookingId,
  amount,
  paidOn: date(paidOn),
});

// Fernández: confirmed, 7 nights × 100.000 = 700.000, deposit 280.000.
const fernandez = byId("booking-fernandez");
// Rossi: deposit pending, custom total 720.000.
const rossi = byId("booking-rossi");

describe("amount collected and due", () => {
  it("counts the deposit once confirmed", () => {
    expect(amountCollected(fernandez, [])).toBe(280_000);
    expect(amountDue(fernandez, [])).toBe(420_000);
  });

  it("owes the whole total while the deposit is pending", () => {
    expect(amountCollected(rossi, [])).toBe(0);
    expect(amountDue(rossi, [])).toBe(720_000);
  });

  it("adds partial payments until the balance is closed", () => {
    const partial = [pay(fernandez.id, 300_000)];
    expect(amountDue(fernandez, partial)).toBe(120_000);
    const full = [...partial, pay(fernandez.id, 120_000)];
    expect(amountDue(fernandez, full)).toBe(0);
  });

  it("ignores other bookings' payments and never goes negative", () => {
    expect(amountDue(fernandez, [pay(rossi.id, 100_000)])).toBe(420_000);
    expect(amountDue(fernandez, [pay(fernandez.id, 2_000_000)])).toBe(0);
  });

  it("owner use owes nothing", () => {
    expect(amountDue(byId("booking-owner-use"), [])).toBe(0);
  });
});

describe("receivables", () => {
  it("lists bookings that owe, oldest first, flagging guests who already arrived", () => {
    const list = receivables(seedBookings, [], date("2027-01-15"));
    expect(list.map((r) => r.booking.id).slice(0, 3)).toEqual([
      "booking-gomez-2026",
      "booking-fernandez-2026",
      "booking-molina",
    ]);
    expect(list.find((r) => r.booking.id === "booking-rossi")).toMatchObject({
      due: 720_000,
      overdue: true,
    });
    expect(list.find((r) => r.booking.id === "booking-paz")?.overdue).toBe(false);
  });

  it("drops bookings once paid in full", () => {
    const paid = [pay(fernandez.id, 420_000)];
    const list = receivables(seedBookings, paid, date("2027-01-15"));
    expect(list.some((r) => r.booking.id === fernandez.id)).toBe(false);
  });
});

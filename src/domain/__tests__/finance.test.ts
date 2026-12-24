import { describe, expect, it } from "vitest";

import { seedBookings, seedExpenses } from "@/data/seed";

import { monthBounds } from "@/lib/dates";

import { monthlyFinance, periodFinance } from "../finance";
import type { Booking, Expense, Payment } from "../model";
import { amountDue } from "../payments";
import { date, month } from "./test-utils";

/** Every balance collected: the spec §8 numbers. */
const paidInFull: Payment[] = seedBookings.map((b) => ({
  id: `payment-${b.id}`,
  bookingId: b.id,
  amount: Math.max(1, amountDue(b, [])),
  paidOn: date(b.checkIn),
}));

describe("monthlyFinance — spec §8 acceptance (January 2027, all collected)", () => {
  const result = monthlyFinance(seedBookings, seedExpenses, paidInFull, month("2027-01"));

  it("prorates income by night across month boundaries", () => {
    expect(result.income).toBe(2_365_000);
    expect(result.receivable).toBe(0);
  });

  it("sums expenses not charged to the guest", () => {
    expect(result.expenses).toBe(229_000);
  });

  it("reports recovered amounts apart, without subtracting them from net", () => {
    expect(result.recovered).toBe(15_000);
    expect(result.net).toBe(2_136_000);
  });

  it("computes a 90% margin", () => {
    expect(Math.round((result.margin ?? 0) * 100)).toBe(90);
  });

  it("counts guest nights for occupancy, excluding owner use", () => {
    // Jan 1 (Gómez) + 3–9 (Fernández, 7) + 14–20 (Rossi, 7) + 24–30 (Benítez, 7) + 31 (Paz)
    expect(result.rentedNights).toBe(23);
    expect(result.ownerUseNights).toBe(4);
    expect(result.occupancy).toBeCloseTo(23 / 31);
  });

  it("breaks expenses down by category", () => {
    expect(result.expensesByCategory).toEqual({
      damage: 38_000,
      maintenance: 62_000,
      plumbing: 0,
      electricity: 0,
      cleaning: 75_000,
      utilities: 54_000,
      issue: 0,
      other: 0,
    });
  });
});

describe("monthlyFinance — only what was collected", () => {
  const result = monthlyFinance(seedBookings, seedExpenses, [], month("2027-01"));

  it("counts confirmed deposits as income and the rest as receivable", () => {
    // Gómez 1 of 7 nights × 250.000 deposit + Fernández 280.000 + Benítez 300.000;
    // Rossi and Paz still owe their deposits.
    expect(result.income).toBe(615_714);
    expect(result.income + result.receivable).toBe(2_365_000);
    expect(result.net).toBe(615_714 - 229_000);
  });

  it("adds partial payments", () => {
    const partial: Payment[] = [
      { id: "p1", bookingId: "booking-fernandez", amount: 200_000, paidOn: date("2027-01-03") },
    ];
    const withPayment = monthlyFinance(seedBookings, seedExpenses, partial, month("2027-01"));
    expect(withPayment.income).toBe(result.income + 200_000);
    expect(withPayment.receivable).toBe(result.receivable - 200_000);
  });
});

describe("monthlyFinance — edge cases", () => {
  it("splits a stay across December and January by nights", () => {
    const december = monthlyFinance(seedBookings, [], paidInFull, month("2026-12"));
    // Molina 3 × 60.000 + Gómez 6 of 7 nights × 90.000
    expect(december.income).toBe(180_000 + 540_000);
  });

  it("has no margin when there is no income", () => {
    const empty = monthlyFinance([], seedExpenses, [], month("2027-03"));
    expect(empty.income).toBe(0);
    expect(empty.margin).toBeNull();
  });
});

describe("periodFinance", () => {
  const stay: Booking = {
    id: "booking-period",
    propertyId: seedBookings[0]?.propertyId ?? "property-1",
    code: "#9001",
    contactId: "contact-gomez",
    checkIn: date("2026-10-28"),
    checkOut: date("2026-11-03"),
    guests: 2,
    status: "confirmed",
    nightlyRate: 10_000,
    customTotal: null,
    deposit: 60_000,
    color: "ocean",
    notes: null,
  };
  const expenseOn = (id: string, on: string, amount: number): Expense => ({
    id,
    propertyId: stay.propertyId,
    date: date(on),
    category: "cleaning",
    description: "Limpieza",
    amount,
    chargedToGuest: false,
    pending: false,
  });

  it("equals monthlyFinance for a calendar month", () => {
    expect(
      periodFinance(seedBookings, seedExpenses, paidInFull, monthBounds(month("2027-01"))),
    ).toEqual(monthlyFinance(seedBookings, seedExpenses, paidInFull, month("2027-01")));
  });

  it("prorates a stay crossing the range start", () => {
    const result = periodFinance([stay], [], [], {
      start: date("2026-11-01"),
      end: date("2027-04-01"),
    });
    expect(result.rentedNights).toBe(2);
    expect(result.income).toBe(20_000);
    expect(result.days).toBe(151);
    expect(result.occupancy).toBeCloseTo(2 / 151);
  });

  it("counts expenses by date inside the range only", () => {
    const result = periodFinance(
      [],
      [
        expenseOn("e1", "2026-10-31", 5_000),
        expenseOn("e2", "2026-11-01", 7_000),
        expenseOn("e3", "2027-04-01", 9_000),
      ],
      [],
      { start: date("2026-11-01"), end: date("2027-04-01") },
    );
    expect(result.expenses).toBe(7_000);
  });
});

import { describe, expect, it } from "vitest";

import { guestReport } from "../guest-report";
import type { Booking, Expense, Payment } from "../model";
import { periodReport } from "../period-report";
import { date } from "./test-utils";

const december = { start: date("2026-12-01"), end: date("2027-01-01") };
const booking = (over: Partial<Booking>): Booking => ({
  id: "b1",
  propertyId: "p1",
  code: "#0001",
  contactId: "c1",
  checkIn: date("2026-12-28"),
  checkOut: date("2027-01-04"),
  guests: 4,
  status: "confirmed",
  nightlyRate: 100_000,
  customTotal: null,
  deposit: 200_000,
  color: "sea",
  notes: null,
  ...over,
});
const expense = (id: string, day: string, over: Partial<Expense> = {}): Expense => ({
  id,
  propertyId: "p1",
  date: date(day),
  category: "damage",
  description: id,
  amount: 30_000,
  chargedToGuest: false,
  pending: false,
  ...over,
});
const payments: Payment[] = [
  { id: "pay1", bookingId: "b1", amount: 150_000, paidOn: date("2027-01-04") },
];

describe("guestReport", () => {
  it("says what a guest paid and what was spent, for the December part of the stay", () => {
    const report = guestReport(
      {
        bookings: [booking({})],
        expenses: [
          expense("canilla", "2026-12-30"),
          expense("vaso", "2026-12-31", { amount: 5_000, chargedToGuest: true }),
          expense("enero", "2027-01-02"),
        ],
        payments,
      },
      december,
    );
    expect(report.stays).toHaveLength(1);
    expect(report.stays[0]).toMatchObject({
      collected: 350_000,
      inPeriod: { nights: 4, collected: 200_000 },
      ownerCost: 30_000,
      guestCost: 5_000,
      net: 170_000,
    });
    expect(report.expenses.map((e) => e.expense.id)).toEqual(["canilla", "vaso"]);
  });

  it("lists the deposit without a date and every payment of those guests", () => {
    const report = guestReport({ bookings: [booking({})], expenses: [], payments }, december);
    expect(report.payments.map((p) => [p.concept, p.paidOn, p.amount])).toEqual([
      ["deposit", null, 200_000],
      ["payment", "2027-01-04", 150_000],
    ]);
  });

  it("doesn't list a deposit that wasn't collected", () => {
    const report = guestReport(
      { bookings: [booking({ status: "deposit_pending" })], expenses: [], payments: [] },
      december,
    );
    expect(report.payments).toEqual([]);
  });

  it("gives a turnover day's expense to whoever left, even with no nights in the period", () => {
    const report = guestReport(
      {
        bookings: [
          booking({ id: "out", checkIn: date("2026-11-28"), checkOut: date("2026-12-01") }),
          booking({ id: "in", checkIn: date("2026-12-01"), checkOut: date("2026-12-05") }),
        ],
        expenses: [expense("silla", "2026-12-01")],
        payments: [],
      },
      december,
    );
    expect(report.stays.map((s) => [s.booking.id, s.inPeriod.nights, s.ownerCost])).toEqual([
      ["out", 0, 30_000],
      ["in", 4, 0],
    ]);
  });

  it("leaves owner use out of the guests but keeps its expenses, and those of an empty house", () => {
    const report = guestReport(
      {
        bookings: [
          booking({
            id: "own",
            status: "owner_use",
            contactId: null,
            code: null,
            checkIn: date("2026-12-05"),
            checkOut: date("2026-12-07"),
          }),
        ],
        expenses: [expense("propio", "2026-12-06"), expense("libre", "2026-12-20")],
        payments: [],
      },
      december,
    );
    expect(report.stays).toEqual([]);
    expect(report.expenses.map((e) => e.booking?.id)).toEqual(["own", undefined]);
  });

  it("collects the same as the general report", () => {
    const data = {
      bookings: [
        booking({ customTotal: 333_333, deposit: 100_001 }),
        booking({ id: "b2", checkIn: date("2026-12-10"), checkOut: date("2026-12-13") }),
      ],
      expenses: [],
      payments,
    };
    const collected = guestReport(data, december).stays.reduce(
      (sum, s) => sum + s.inPeriod.collected,
      0,
    );
    expect(Math.round(collected)).toBe(periodReport(data, december).total.income);
  });
});

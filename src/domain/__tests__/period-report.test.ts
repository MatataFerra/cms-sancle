import { describe, expect, it } from "vitest";

import type { Booking, Expense, Payment } from "../model";
import {
  fullRange,
  periodReport,
  rangeFromDays,
  seasonsWithRecords,
  type DateRange,
} from "../period-report";
import { date, month } from "./test-utils";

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
const payment = (over: Partial<Payment>): Payment => ({
  id: "pay1",
  bookingId: "b1",
  amount: 150_000,
  paidOn: date("2026-12-28"),
  ...over,
});
const expense = (over: Partial<Expense>): Expense => ({
  id: "e1",
  propertyId: "p1",
  date: date("2026-12-31"),
  category: "cleaning",
  description: "Limpieza",
  amount: 30_000,
  chargedToGuest: false,
  pending: false,
  ...over,
});
const december = { start: date("2026-12-01"), end: date("2027-01-01") };

describe("periodReport", () => {
  it("counts only December's share of a stay from 28/12 to 4/1", () => {
    const report = periodReport(
      { bookings: [booking({})], expenses: [], payments: [payment({})] },
      december,
    );
    // 7 nights, $700.000, $350.000 collected (deposit included): 4 nights are in December.
    expect(report.stays[0]).toMatchObject({
      nights: 7,
      total: 700_000,
      collected: 350_000,
      due: 350_000,
      inPeriod: { nights: 4, collected: 200_000, due: 200_000 },
    });
    expect(report.total).toMatchObject({ income: 200_000, receivable: 200_000, rentedNights: 4 });
  });

  it("cuts a stay longer than the period at both edges", () => {
    const report = periodReport(
      { bookings: [booking({})], expenses: [], payments: [] },
      { start: date("2026-12-30"), end: date("2027-01-02") },
    );
    expect(report.stays[0]?.inPeriod.nights).toBe(3);
    expect(report.months.map((m) => [m.month, m.finance.days, m.finance.rentedNights])).toEqual([
      ["2026-12", 2, 2],
      ["2027-01", 1, 1],
    ]);
  });

  it("adds up the stays to the period's figures", () => {
    const bookings = [
      booking({ customTotal: 333_333, deposit: 100_001 }),
      booking({ id: "b2", checkIn: date("2026-12-10"), checkOut: date("2026-12-13") }),
    ];
    const report = periodReport({ bookings, expenses: [], payments: [] }, december);
    const sum = report.stays.reduce((acc, s) => acc + s.inPeriod.collected, 0);
    expect(Math.round(sum)).toBe(report.total.income);
  });

  it("leaves out stays that end the day the period starts, and lists owner use without money", () => {
    const report = periodReport(
      {
        bookings: [
          booking({ checkIn: date("2026-11-28"), checkOut: date("2026-12-01") }),
          booking({
            id: "own",
            status: "owner_use",
            contactId: null,
            code: null,
            checkIn: date("2026-12-05"),
            checkOut: date("2026-12-07"),
          }),
        ],
        expenses: [],
        payments: [],
      },
      december,
    );
    expect(report.stays).toHaveLength(1);
    expect(report.stays[0]).toMatchObject({ total: 0, collected: 0, inPeriod: { nights: 2 } });
  });

  it("ends at the last month a date can have", () => {
    // Input dates stop at 2100; this is the loop's own limit ("10000-01" sorts before "9999-12").
    const range = { start: "9999-12-01", end: "9999-12-31" } as DateRange;
    const report = periodReport({ bookings: [], expenses: [], payments: [] }, range);
    expect(report.months.map((m) => [m.month, m.finance.days])).toEqual([["9999-12", 30]]);
  });

  it("lists payments and expenses by their own date, last day included", () => {
    const report = periodReport(
      {
        bookings: [booking({})],
        expenses: [expense({}), expense({ id: "e2", date: date("2027-01-01") })],
        payments: [payment({}), payment({ id: "pay2", paidOn: date("2027-01-04") })],
      },
      december,
    );
    expect(report.expenses.map((e) => e.id)).toEqual(["e1"]);
    expect(report.payments.map((p) => [p.payment.id, p.booking?.id])).toEqual([["pay1", "b1"]]);
  });
});

describe("fullRange", () => {
  it("spans every record", () => {
    expect(
      fullRange(
        {
          bookings: [booking({})],
          expenses: [expense({ date: date("2027-02-10") })],
          payments: [payment({ paidOn: date("2026-11-01") })],
        },
        date("2026-12-24"),
      ),
    ).toEqual({ start: "2026-11-01", end: "2027-02-11" });
  });

  it("is the current month without data", () => {
    expect(fullRange({ bookings: [], expenses: [], payments: [] }, date("2026-12-24"))).toEqual(
      december,
    );
  });
});

describe("seasonsWithRecords", () => {
  const window = { startMonth: 11, endMonth: 3 };
  const none = { bookings: [], expenses: [], payments: [] };
  const labels = (...args: Parameters<typeof seasonsWithRecords>) =>
    seasonsWithRecords(...args).map((s) => s.label);

  it("lists each season once, oldest first, from any month on screen", () => {
    const data = {
      bookings: [
        booking({ checkIn: date("2028-01-10"), checkOut: date("2028-01-20") }),
        booking({ id: "b2" }),
      ],
      expenses: [expense({ date: date("2027-02-10") })],
      payments: [payment({ paidOn: date("2025-12-01") })],
    };
    expect(labels(data, window, month("2027-07"))).toEqual([
      "Temporada 25/26",
      "Temporada 26/27",
      "Temporada 27/28",
    ]);
  });

  it("includes the season on screen even when it's empty", () => {
    expect(labels(none, window, month("2027-11"))).toEqual(["Temporada 27/28"]);
    expect(labels(none, window, month("2027-07"))).toEqual([]);
  });

  it("counts a stay that only reaches into the season, but not one leaving on its first day", () => {
    const stay = (checkOut: string) => ({
      ...none,
      bookings: [booking({ checkIn: date("2027-10-28"), checkOut: date(checkOut) })],
    });
    expect(labels(stay("2027-11-02"), window, month("2027-07"))).toEqual(["Temporada 27/28"]);
    expect(labels(stay("2027-11-01"), window, month("2027-07"))).toEqual([]);
  });
});

describe("rangeFromDays", () => {
  it("includes both days and accepts a single one", () => {
    expect(rangeFromDays(date("2026-12-24"), date("2026-12-24"))).toEqual({
      start: "2026-12-24",
      end: "2026-12-25",
    });
  });

  it("rejects a reversed or absurdly long range", () => {
    expect(rangeFromDays(date("2026-12-24"), date("2026-12-23"))).toBeNull();
    expect(rangeFromDays(date("2000-01-01"), date("2100-01-01"))).toBeNull();
  });
});

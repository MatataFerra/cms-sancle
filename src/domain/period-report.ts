import {
  addDays,
  daysBetween,
  monthBounds,
  shiftYearMonth,
  toEpochDay,
  yearMonthOf,
  type PlainDate,
  type YearMonth,
} from "@/lib/dates";

import { bookingTotal, nights, sortByCheckIn } from "./booking";
import { nightsInRange, periodFinance, type PeriodFinance } from "./finance";
import type { Booking, Expense, Payment } from "./model";
import { amountCollected } from "./payments";
import { seasonFor, type Season, type SeasonWindow } from "./season";

/** `end` is exclusive, like every range in the domain. */
export type DateRange = { start: PlainDate; end: PlainDate };

export type ReportStay = {
  booking: Booking;
  /** The whole stay. */
  nights: number;
  total: number;
  /** Deposit included. */
  collected: number;
  due: number;
  /**
   * Only the nights inside the period and their share of the money. Not rounded: a column of
   * these adds up to the period's figures.
   */
  inPeriod: { nights: number; collected: number; due: number };
};

export type PeriodReport = {
  range: DateRange;
  total: PeriodFinance;
  /** One per calendar month, cut at the edges of the range. */
  months: { month: YearMonth; finance: PeriodFinance }[];
  stays: ReportStay[];
  /** By payment date. */
  payments: { payment: Payment; booking: Booking | undefined }[];
  /** By expense date. */
  expenses: Expense[];
};

type ReportData = {
  bookings: readonly Booking[];
  expenses: readonly Expense[];
  payments: readonly Payment[];
};

export function periodReport(
  { bookings, expenses, payments }: ReportData,
  range: DateRange,
): PeriodReport {
  const inside = (date: PlainDate) => date >= range.start && date < range.end;
  const byId = new Map(bookings.map((b) => [b.id, b]));

  return {
    range,
    total: periodFinance(bookings, expenses, payments, range),
    months: monthsIn(range).map(({ month, ...part }) => ({
      month,
      finance: periodFinance(bookings, expenses, payments, part),
    })),
    stays: sortByCheckIn(bookings)
      .map((booking) => reportStay(booking, payments, range))
      .filter((stay) => stay.inPeriod.nights > 0),
    payments: payments
      .filter((p) => inside(p.paidOn))
      .sort((a, b) => a.paidOn.localeCompare(b.paidOn))
      .map((payment) => ({ payment, booking: byId.get(payment.bookingId) })),
    expenses: expenses.filter((e) => inside(e.date)).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/** A stay's money: whole, and the share of the nights inside the period. */
export function reportStay(
  booking: Booking,
  payments: readonly Payment[],
  range: DateRange,
): ReportStay {
  const total = bookingTotal(booking);
  const collected = amountCollected(booking, payments);
  const due = total - collected;
  const stayNights = nights(booking);
  const inRange = nightsInRange(booking, range.start, range.end);
  return {
    booking,
    nights: stayNights,
    total,
    collected,
    due,
    inPeriod: {
      nights: inRange,
      collected: (collected * inRange) / stayNights,
      due: (due * inRange) / stayNights,
    },
  };
}

function monthsIn({ start, end }: DateRange): (DateRange & { month: YearMonth })[] {
  const parts: (DateRange & { month: YearMonth })[] = [];
  for (let month = yearMonthOf(start); ; month = shiftYearMonth(month, 1)) {
    const bounds = monthBounds(month);
    // As numbers: past 9999 the year has five digits and text order would never end the loop.
    if (toEpochDay(bounds.start) >= toEpochDay(end)) return parts;
    parts.push({
      month,
      start: bounds.start > start ? bounds.start : start,
      end: toEpochDay(bounds.end) < toEpochDay(end) ? bounds.end : end,
    });
  }
}

/** From the first to the last day with anything recorded; the current month when empty. */
export function fullRange({ bookings, expenses, payments }: ReportData, today: PlainDate) {
  const records = [...expenses.map((e) => e.date), ...payments.map((p) => p.paidOn)];
  const starts = [...bookings.map((b) => b.checkIn), ...records].sort();
  const ends = [...bookings.map((b) => b.checkOut), ...records.map((d) => addDays(d, 1))].sort();
  const start = starts[0];
  const end = ends.at(-1);
  if (start && end) return { start, end } satisfies DateRange;
  const month = monthBounds(yearMonthOf(today));
  return { start: month.start, end: month.end } satisfies DateRange;
}

/** The seasons with a stay, an expense or a payment, oldest first, plus the one of `month`. */
export function seasonsWithRecords(
  { bookings, expenses, payments }: ReportData,
  window: SeasonWindow,
  month: YearMonth,
): Season[] {
  const months = new Set<YearMonth>([
    month,
    ...expenses.map((e) => yearMonthOf(e.date)),
    ...payments.map((p) => yearMonthOf(p.paidOn)),
    ...bookings.flatMap((b) =>
      // By nights: leaving on the season's first day isn't staying in it.
      monthsIn({ start: b.checkIn, end: b.checkOut }).map((part) => part.month),
    ),
  ]);
  const seasons = new Map<PlainDate, Season>();
  for (const m of months) {
    const season = seasonFor(m, window);
    if (season) seasons.set(season.start, season);
  }
  return [...seasons.values()].sort((a, b) => a.start.localeCompare(b.start));
}

/** Longest period the export accepts: it draws one row per month. */
const MAX_PERIOD_DAYS = 366 * 50;

/** A range from its first and last day, both included; null when it's reversed or absurdly long. */
export function rangeFromDays(first: PlainDate, last: PlainDate): DateRange | null {
  const end = addDays(last, 1);
  const days = daysBetween(first, end);
  return days >= 1 && days <= MAX_PERIOD_DAYS ? { start: first, end } : null;
}

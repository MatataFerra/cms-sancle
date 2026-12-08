import { addMonths, format } from "date-fns";
import { es } from "date-fns/locale";
import { z } from "zod";

export const APP_TIME_ZONE = "America/Argentina/Buenos_Aires";

/** A calendar date without time or zone, formatted `YYYY-MM-DD`. */
export type PlainDate = string & { readonly __brand: "PlainDate" };

/** A calendar month, formatted `YYYY-MM` (used in the `?mes=` query param). */
export type YearMonth = string & { readonly __brand: "YearMonth" };

const plainDateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const yearMonthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const plainDateSchema = z
  .string()
  .regex(plainDateRegex)
  .refine((value) => {
    const [y, m, d] = value.split("-").map(Number) as [number, number, number];
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }, "Fecha inexistente")
  .transform((value) => value as PlainDate);

export const yearMonthSchema = z
  .string()
  .regex(yearMonthRegex)
  .transform((value) => value as YearMonth);

const argentinaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's date in Argentina, regardless of the server or browser time zone. */
export function todayInArgentina(now: Date = new Date()): PlainDate {
  return argentinaDateFormatter.format(now) as PlainDate;
}

export function yearMonthOf(date: PlainDate): YearMonth {
  return date.slice(0, 7) as YearMonth;
}

/** Parses a `?mes=` value, returning `null` when missing or malformed. */
export function parseYearMonth(value: string | null | undefined): YearMonth | null {
  const result = yearMonthSchema.safeParse(value);
  return result.success ? result.data : null;
}

function yearMonthToLocalDate(month: YearMonth): Date {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(y, m - 1, 1);
}

export function shiftYearMonth(month: YearMonth, delta: number): YearMonth {
  return format(addMonths(yearMonthToLocalDate(month), delta), "yyyy-MM") as YearMonth;
}

/** "diciembre 2026" */
export function formatYearMonth(month: YearMonth): string {
  return format(yearMonthToLocalDate(month), "LLLL yyyy", { locale: es });
}

const MS_PER_DAY = 86_400_000;

/** Days since 1970-01-01 for a plain date (UTC arithmetic, so no DST surprises). */
export function toEpochDay(date: PlainDate): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
}

export function fromEpochDay(day: number): PlainDate {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10) as PlainDate;
}

export function addDays(date: PlainDate, days: number): PlainDate {
  return fromEpochDay(toEpochDay(date) + days);
}

/** `to − from` in days. */
export function daysBetween(from: PlainDate, to: PlainDate): number {
  return toEpochDay(to) - toEpochDay(from);
}

/** First day of the month and first day of the next one (half-open range). */
export function monthBounds(month: YearMonth): { start: PlainDate; end: PlainDate; days: number } {
  const start = `${month}-01` as PlainDate;
  const end = `${shiftYearMonth(month, 1)}-01` as PlainDate;
  return { start, end, days: daysBetween(start, end) };
}

export function isInMonth(date: PlainDate, month: YearMonth): boolean {
  return yearMonthOf(date) === month;
}

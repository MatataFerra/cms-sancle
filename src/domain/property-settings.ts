import { DEFAULT_SEASON_WINDOW } from "./season";
import { MAX_GUESTS } from "./vocabulary";

/**
 * Per-property settings. Client-safe (no zod): the booking form and the screens read them.
 * Amounts are stored as plain integers: the currency only says how to show them, it never
 * converts anything.
 */

export const CURRENCIES = ["ARS", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_LABEL: Record<Currency, string> = {
  ARS: "Pesos (ARS)",
  USD: "Dólares (USD)",
};

/** Highest guest count any property can allow (a sanity cap; each property sets its own). */
export const GUEST_LIMIT = MAX_GUESTS;

export const DEFAULT_CHECK_IN_TIME = "15:00";
export const DEFAULT_CHECK_OUT_TIME = "10:00";
export const DEFAULT_MAX_GUESTS = 8;

export type PropertySettings = {
  currency: Currency;
  /** "HH:MM", 24 h. */
  checkInTime: string;
  checkOutTime: string;
  maxGuests: number;
  /** Pre-fills the nightly rate of new bookings; null leaves it empty. */
  suggestedNightlyRate: number | null;
  /** The high season, as month numbers 1-12 (see domain/season.ts). */
  seasonStartMonth: number;
  seasonEndMonth: number;
};

export const DEFAULT_PROPERTY_SETTINGS: PropertySettings = {
  currency: "ARS",
  checkInTime: DEFAULT_CHECK_IN_TIME,
  checkOutTime: DEFAULT_CHECK_OUT_TIME,
  maxGuests: DEFAULT_MAX_GUESTS,
  suggestedNightlyRate: null,
  seasonStartMonth: DEFAULT_SEASON_WINDOW.startMonth,
  seasonEndMonth: DEFAULT_SEASON_WINDOW.endMonth,
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isClockTime(value: string): boolean {
  return TIME.test(value);
}

/** Times offered for check-in/out: every half hour of the day, in 24-hour format. */
export const CLOCK_TIMES: readonly string[] = Array.from({ length: 48 }, (_, i) => {
  const hours = String(Math.floor(i / 2)).padStart(2, "0");
  return `${hours}:${i % 2 === 0 ? "00" : "30"}`;
});

/** The half-hour options, plus `current` when it's a valid time off that grid, in order. */
export function clockOptions(current: string): string[] {
  if (!isClockTime(current) || CLOCK_TIMES.includes(current)) return [...CLOCK_TIMES];
  return [...CLOCK_TIMES, current].sort();
}

function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Time to clean on a turnover day, between one guest leaving and the next arriving:
 * "10:00" → "15:00" is 5 hours. Zero or less means there's no gap.
 */
export function turnoverGapHours(checkOutTime: string, checkInTime: string): number {
  return (minutesOf(checkInTime) - minutesOf(checkOutTime)) / 60;
}

/** "5 horas", "1 hora", "2,5 horas". */
export function formatHours(hours: number): string {
  const text = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(hours);
  return `${text} ${hours === 1 ? "hora" : "horas"}`;
}

import { daysBetween, type PlainDate } from "@/lib/dates";

import type { Booking } from "./model";

export type Stay = Pick<Booking, "checkIn" | "checkOut">;
type Priced = Pick<Booking, "status" | "checkIn" | "checkOut" | "nightlyRate" | "customTotal">;

export const CHECK_IN_TIME = "15:00";
export const CHECK_OUT_TIME = "10:00";

export function nights(stay: Stay): number {
  return daysBetween(stay.checkIn, stay.checkOut);
}

export function isGuestBooking(booking: Pick<Booking, "status">): boolean {
  return booking.status !== "owner_use";
}

/** Rate × nights, unless a custom total was agreed. Owner use is free. */
export function bookingTotal(booking: Priced): number {
  if (booking.status === "owner_use") return 0;
  return booking.customTotal ?? booking.nightlyRate * nights(booking);
}

/** The whole total is owed while the deposit is pending. */
export function bookingBalance(booking: Priced & Pick<Booking, "deposit">): number {
  const total = bookingTotal(booking);
  return booking.status === "deposit_pending" ? total : total - booking.deposit;
}

/** Positive: discount over the rate-based price; negative: surcharge. */
export function customTotalDifference(
  booking: Pick<Booking, "checkIn" | "checkOut" | "nightlyRate" | "customTotal">,
): number {
  if (booking.customTotal === null) return 0;
  return booking.nightlyRate * nights(booking) - booking.customTotal;
}

/** Two stays overlap when they share a night; same-day turnover is allowed. */
export function overlaps(a: Stay, b: Stay): boolean {
  return a.checkIn < b.checkOut && a.checkOut > b.checkIn;
}

/** The first existing booking that clashes with `candidate` (ignoring itself when editing). */
export function findOverlap<T extends Stay & Pick<Booking, "id">>(
  candidate: Stay & { id?: string },
  bookings: readonly T[],
): T | undefined {
  return bookings.find((b) => b.id !== candidate.id && overlaps(candidate, b));
}

/** The booking whose night starts on `date` (check-in ≤ date < check-out). */
export function bookingOnNight<T extends Stay>(
  bookings: readonly T[],
  date: PlainDate,
): T | undefined {
  return bookings.find((b) => b.checkIn <= date && date < b.checkOut);
}

export type Turnover<T> = { date: PlainDate; outgoing: T; incoming: T };

/** One stay checks out (10:00) and another checks in (15:00) on the same day. */
export function turnoverOn<T extends Stay>(
  bookings: readonly T[],
  date: PlainDate,
): Turnover<T> | null {
  const outgoing = bookings.find((b) => b.checkOut === date);
  const incoming = bookings.find((b) => b.checkIn === date);
  return outgoing && incoming ? { date, outgoing, incoming } : null;
}

export function sortByCheckIn<T extends Stay>(bookings: readonly T[]): T[] {
  return [...bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn));
}

/** Guest stays that haven't ended yet (the "Calendario" tab counter). */
export function upcomingStays<T extends Stay & Pick<Booking, "status">>(
  bookings: readonly T[],
  today: PlainDate,
): T[] {
  return sortByCheckIn(bookings.filter((b) => isGuestBooking(b) && b.checkOut > today));
}

/** Next guest arrival from today on (spec "Próxima entrada"). */
export function nextCheckIn<T extends Stay & Pick<Booking, "status">>(
  bookings: readonly T[],
  today: PlainDate,
): T | undefined {
  return sortByCheckIn(bookings.filter((b) => isGuestBooking(b) && b.checkIn >= today))[0];
}

/** Next visible code for a property: highest existing "#NNNN" + 1. */
export function nextBookingCode(existingCodes: readonly (string | null)[]): string {
  const max = existingCodes.reduce((acc, code) => {
    const n = code ? Number.parseInt(code.replace("#", ""), 10) : Number.NaN;
    return Number.isNaN(n) ? acc : Math.max(acc, n);
  }, 0);
  return `#${String(max + 1).padStart(4, "0")}`;
}

/** Same-day turnovers around a stay, for the form and booking-detail notices. */
export function adjacentStays<T extends Pick<Booking, "id" | "checkIn" | "checkOut">>(
  stay: { id?: string; checkIn: PlainDate; checkOut: PlainDate },
  bookings: readonly T[],
): { before: T | undefined; after: T | undefined } {
  const others = bookings.filter((b) => b.id !== stay.id);
  return {
    before: others.find((b) => b.checkOut === stay.checkIn),
    after: others.find((b) => b.checkIn === stay.checkOut),
  };
}

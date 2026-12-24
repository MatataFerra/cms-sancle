import type { PlainDate } from "@/lib/dates";

import { bookingOnNight, isGuestBooking } from "./booking";
import type { Booking, Expense, ExpenseCategory } from "./model";

/**
 * The stay an expense belongs to (spec §4.6): first the booking checking out that day
 * (what's found on departure belongs to whoever leaves), otherwise the one occupying that night.
 */
export function stayForDate<T extends Pick<Booking, "checkIn" | "checkOut">>(
  bookings: readonly T[],
  date: PlainDate,
): T | undefined {
  return bookings.find((b) => b.checkOut === date) ?? bookingOnNight(bookings, date);
}

/** "Cobrado al huésped" is only available when a guest (not owner use) was there that day. */
export function canChargeToGuest(bookings: readonly Booking[], date: PlainDate): boolean {
  const stay = stayForDate(bookings, date);
  return stay !== undefined && isGuestBooking(stay);
}

/** Categories shown in a booking's "Durante esta estadía" (no cleaning, maintenance, utilities). */
export const STAY_INCIDENT_CATEGORIES: readonly ExpenseCategory[] = [
  "damage",
  "plumbing",
  "electricity",
  "issue",
  "other",
];

export function stayIncidents(
  booking: Pick<Booking, "id">,
  bookings: readonly Booking[],
  expenses: readonly Expense[],
): { incidents: Expense[]; ownerCost: number } {
  const incidents = expenses
    .filter(
      (e) =>
        STAY_INCIDENT_CATEGORIES.includes(e.category) &&
        stayForDate(bookings, e.date)?.id === booking.id,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const ownerCost = incidents.reduce((sum, e) => sum + (e.chargedToGuest ? 0 : e.amount), 0);
  return { incidents, ownerCost };
}

import { addDays, type PlainDate } from "@/lib/dates";

import { bookingOnNight, isGuestBooking } from "./booking";
import type { Booking, Payment } from "./model";
import { amountDue } from "./payments";

/** How the properties list summarizes a house: today, what's next and the coming nights. */

export const OUTLOOK_DAYS = 30;

export type NightKind = "rented" | "owner" | "free";

export type PropertyOutlook = {
  /** Who sleeps there tonight (guest or owner use). */
  tonight: Booking | null;
  /** Next guest arrival after today (a turnover today counts). */
  nextArrival: Booking | null;
  /** One entry per night from today, OUTLOOK_DAYS long. */
  nights: NightKind[];
  /** Guest nights / OUTLOOK_DAYS. */
  occupancy: number;
  /** Guest stays that haven't ended yet. */
  upcomingStays: number;
  /** What guests still owe, across every stay. */
  receivable: number;
};

export function propertyOutlook(
  bookings: readonly Booking[],
  payments: readonly Payment[],
  today: PlainDate,
): PropertyOutlook {
  const nights = Array.from({ length: OUTLOOK_DAYS }, (_, i): NightKind => {
    const booking = bookingOnNight(bookings, addDays(today, i));
    if (!booking) return "free";
    return isGuestBooking(booking) ? "rented" : "owner";
  });
  const guests = bookings.filter((b) => isGuestBooking(b));
  const tonight = bookingOnNight(bookings, today) ?? null;
  const nextArrival =
    guests
      .filter((b) => b.checkIn >= today && b.id !== tonight?.id)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0] ?? null;
  return {
    tonight,
    nextArrival,
    nights,
    occupancy: nights.filter((n) => n === "rented").length / OUTLOOK_DAYS,
    upcomingStays: guests.filter((b) => b.checkOut > today).length,
    receivable: guests.reduce((sum, b) => sum + amountDue(b, payments), 0),
  };
}

import type { PlainDate } from "@/lib/dates";

import { bookingTotal, isGuestBooking } from "./booking";
import type { Booking, Payment } from "./model";

/**
 * What a guest has paid and still owes. The deposit counts once the booking is confirmed;
 * everything after it is a `Payment` (often the whole balance at check-in, sometimes in parts).
 */

type Collectable = Pick<
  Booking,
  "id" | "status" | "checkIn" | "checkOut" | "nightlyRate" | "customTotal" | "deposit"
>;

export function paymentsFor(bookingId: string, payments: readonly Payment[]): Payment[] {
  return payments
    .filter((p) => p.bookingId === bookingId)
    .sort((a, b) => a.paidOn.localeCompare(b.paidOn));
}

export function depositCollected(booking: Pick<Booking, "status" | "deposit">): number {
  return booking.status === "confirmed" ? booking.deposit : 0;
}

/** Deposit (if collected) + balance payments, capped at the total. */
export function amountCollected(booking: Collectable, payments: readonly Payment[]): number {
  if (!isGuestBooking(booking)) return 0;
  const paid = paymentsFor(booking.id, payments).reduce((sum, p) => sum + p.amount, 0);
  return Math.min(bookingTotal(booking), depositCollected(booking) + paid);
}

export function amountDue(booking: Collectable, payments: readonly Payment[]): number {
  return bookingTotal(booking) - amountCollected(booking, payments);
}

export type Receivable<T extends Collectable = Booking> = {
  booking: T;
  due: number;
  /** The guest already arrived (the balance is usually paid at check-in). */
  overdue: boolean;
};

/** Every guest booking that still owes money, oldest check-in first. */
export function receivables<T extends Collectable>(
  bookings: readonly T[],
  payments: readonly Payment[],
  today: PlainDate,
): Receivable<T>[] {
  return bookings
    .filter((b) => isGuestBooking(b))
    .map((booking) => ({
      booking,
      due: amountDue(booking, payments),
      overdue: booking.checkIn <= today,
    }))
    .filter((r) => r.due > 0)
    .sort((a, b) => a.booking.checkIn.localeCompare(b.booking.checkIn));
}

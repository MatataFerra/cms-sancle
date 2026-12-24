import type { PlainDate } from "@/lib/dates";

import { isGuestBooking, sortByCheckIn } from "./booking";
import { stayForDate } from "./expense-stay";
import type { Booking, Expense, Payment } from "./model";
import { depositCollected, paymentsFor } from "./payments";
import { reportStay, type DateRange, type ReportStay } from "./period-report";

export type GuestStayReport = ReportStay & {
  /** Expenses dated inside the period, during this stay, oldest first. */
  expenses: Expense[];
  ownerCost: number;
  guestCost: number;
  /** What the stay left in the period: collected minus the owner's expenses. */
  net: number;
};

export type GuestReport = {
  range: DateRange;
  stays: GuestStayReport[];
  /** What each of those guests paid, whatever the date. A deposit has no date of its own. */
  payments: {
    booking: Booking;
    concept: "deposit" | "payment";
    paidOn: PlainDate | null;
    amount: number;
  }[];
  /** Every expense of the period with the stay it belongs to; without one the house was empty. */
  expenses: { expense: Expense; booking: Booking | undefined }[];
};

/** Who rented in a period, what they paid and what was spent during each stay. */
export function guestReport(
  {
    bookings,
    expenses,
    payments,
  }: {
    bookings: readonly Booking[];
    expenses: readonly Expense[];
    payments: readonly Payment[];
  },
  range: DateRange,
): GuestReport {
  const dated = expenses
    .filter((e) => e.date >= range.start && e.date < range.end)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((expense) => ({ expense, booking: stayForDate(bookings, expense.date) }));

  const stays = sortByCheckIn(bookings.filter((b) => isGuestBooking(b))).flatMap((booking) => {
    const own = dated.filter((d) => d.booking?.id === booking.id).map((d) => d.expense);
    const stay = reportStay(booking, payments, range);
    // Leaving on the first day of the period adds no nights, but that day's breakage is theirs.
    if (stay.inPeriod.nights === 0 && own.length === 0) return [];
    const sum = (list: Expense[]) => list.reduce((total, e) => total + e.amount, 0);
    const ownerCost = sum(own.filter((e) => !e.chargedToGuest));
    return [
      {
        ...stay,
        expenses: own,
        ownerCost,
        guestCost: sum(own.filter((e) => e.chargedToGuest)),
        net: stay.inPeriod.collected - ownerCost,
      },
    ];
  });

  return {
    range,
    stays,
    payments: stays.flatMap(({ booking }) => {
      const deposit = depositCollected(booking);
      return [
        ...(deposit > 0
          ? [{ booking, concept: "deposit" as const, paidOn: null, amount: deposit }]
          : []),
        ...paymentsFor(booking.id, payments).map((p) => ({
          booking,
          concept: "payment" as const,
          paidOn: p.paidOn,
          amount: p.amount,
        })),
      ];
    }),
    expenses: dated,
  };
}

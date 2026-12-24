import { daysBetween, monthBounds, type PlainDate, type YearMonth } from "@/lib/dates";

import { bookingTotal, isGuestBooking, nights } from "./booking";
import type { Booking, Expense, ExpenseCategory, Payment } from "./model";
import { EXPENSE_CATEGORIES } from "./vocabulary";
import { amountCollected } from "./payments";

export type PeriodFinance = {
  /**
   * Money actually collected (deposit + payments), prorated by night: each night in the period
   * adds collected / nights. Owner use adds 0.
   */
  income: number;
  /** What guests still owe for the nights in the period, prorated the same way. */
  receivable: number;
  /** Expenses in the period not charged to the guest. */
  expenses: number;
  /** Expenses charged to the guest — reported apart, not subtracted from net. */
  recovered: number;
  net: number;
  /** net / income, or null when there is no income. */
  margin: number | null;
  rentedNights: number;
  ownerUseNights: number;
  days: number;
  /** Guest nights / days in the period (owner use doesn't count). */
  occupancy: number;
  expensesByCategory: Record<ExpenseCategory, number>;
};

export type MonthlyFinance = PeriodFinance;

/** Nights of a stay inside a range (`end` exclusive). */
export function nightsInRange(
  booking: Pick<Booking, "checkIn" | "checkOut">,
  start: PlainDate,
  end: PlainDate,
): number {
  const from = booking.checkIn > start ? booking.checkIn : start;
  const to = booking.checkOut < end ? booking.checkOut : end;
  return Math.max(0, daysBetween(from, to));
}

/** Figures for any date range; `end` is exclusive. */
export function periodFinance(
  bookings: readonly Booking[],
  expenses: readonly Expense[],
  payments: readonly Payment[],
  range: { start: PlainDate; end: PlainDate },
): PeriodFinance {
  const { start, end } = range;
  const days = daysBetween(start, end);

  let exactIncome = 0;
  let exactBooked = 0;
  let rentedNights = 0;
  let ownerUseNights = 0;
  for (const booking of bookings) {
    const inRange = nightsInRange(booking, start, end);
    if (inRange === 0) continue;
    if (isGuestBooking(booking)) {
      rentedNights += inRange;
      exactIncome += (amountCollected(booking, payments) * inRange) / nights(booking);
      exactBooked += (bookingTotal(booking) * inRange) / nights(booking);
    } else {
      ownerUseNights += inRange;
    }
  }
  const income = Math.round(exactIncome);
  // Rounded as a difference so income + receivable is exactly the booked income.
  const receivable = Math.round(exactBooked) - income;

  const expensesByCategory = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, 0])) as Record<
    ExpenseCategory,
    number
  >;
  let costs = 0;
  let recovered = 0;
  for (const expense of expenses) {
    if (expense.date < start || expense.date >= end) continue;
    if (expense.chargedToGuest) {
      recovered += expense.amount;
    } else {
      costs += expense.amount;
      expensesByCategory[expense.category] += expense.amount;
    }
  }

  const net = income - costs;
  return {
    income,
    receivable,
    expenses: costs,
    recovered,
    net,
    margin: income > 0 ? net / income : null,
    rentedNights,
    ownerUseNights,
    days,
    occupancy: rentedNights / days,
    expensesByCategory,
  };
}

export function monthlyFinance(
  bookings: readonly Booking[],
  expenses: readonly Expense[],
  payments: readonly Payment[],
  month: YearMonth,
): MonthlyFinance {
  return periodFinance(bookings, expenses, payments, monthBounds(month));
}

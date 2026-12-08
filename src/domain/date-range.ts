import { addDays, type PlainDate } from "@/lib/dates";

import { bookingOnNight, type Stay } from "./booking";

/**
 * Range selection for the booking date picker. Nights are half-open like bookings:
 * a stay [checkIn, checkOut) occupies the nights from checkIn to the day before checkOut,
 * so you can check in on the day someone else checks out (turnover).
 */

export type RangeSelection =
  | { phase: "start"; checkIn: PlainDate | null; checkOut: PlainDate | null }
  | { phase: "end"; checkIn: PlainDate; checkOut: null };

/** True when someone else already sleeps there the night of `date`. */
export function isNightTaken(others: readonly Stay[], date: PlainDate): boolean {
  return bookingOnNight(others, date) !== undefined;
}

/** The latest valid check-out for a stay starting on `checkIn`: the next taken night, or null if none. */
export function latestCheckOut(others: readonly Stay[], checkIn: PlainDate): PlainDate | null {
  const next = others
    .filter((b) => b.checkIn > checkIn)
    .map((b) => b.checkIn)
    .sort()[0];
  return next ?? null;
}

export type DayState = {
  /** Can't be tapped in the current phase. */
  disabled: boolean;
  /** Night already booked by someone else (drawn crossed out). */
  taken: boolean;
  isCheckIn: boolean;
  isCheckOut: boolean;
  /** A night of the selected stay. */
  inRange: boolean;
};

export function dayState(
  date: PlainDate,
  selection: RangeSelection,
  others: readonly Stay[],
): DayState {
  const taken = isNightTaken(others, date);
  const { checkIn, checkOut } = selection;
  const inRange = checkIn !== null && checkOut !== null && checkIn <= date && date < checkOut;
  let disabled: boolean;
  if (selection.phase === "start") {
    disabled = taken;
  } else {
    // Picking the check-out: any day after check-in up to the next taken night (which can be
    // a check-out: turnover). Earlier days restart the selection if they're free.
    const limit = latestCheckOut(others, selection.checkIn);
    const validEnd = date > selection.checkIn && (limit === null || date <= limit);
    const validRestart = date <= selection.checkIn && !taken;
    disabled = !validEnd && !validRestart;
  }
  return {
    disabled,
    taken,
    isCheckIn: date === checkIn,
    isCheckOut: date === checkOut,
    inRange,
  };
}

/** Applies a tap on `date`. Returns the new selection; a complete one has phase "start" again. */
export function selectDate(
  selection: RangeSelection,
  date: PlainDate,
  others: readonly Stay[],
): RangeSelection {
  if (dayState(date, selection, others).disabled) return selection;
  if (selection.phase === "end" && date > selection.checkIn) {
    return { phase: "start", checkIn: selection.checkIn, checkOut: date };
  }
  return { phase: "end", checkIn: date, checkOut: null };
}

/** Monday-first weeks covering `month`, with null padding outside it. */
export function monthWeeks(first: PlainDate, days: number): (PlainDate | null)[][] {
  const weekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const cells: (PlainDate | null)[] = [
    ...Array.from({ length: weekday }, () => null),
    ...Array.from({ length: days }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** Nights a new booking starts with when you tap a free day. */
export const DEFAULT_STAY_NIGHTS = 7;

/**
 * Dates for a new booking starting on `checkIn`: a week, cut short at the next arrival so the
 * suggestion never overlaps another stay (turnover on that day is fine).
 */
export function defaultStay(
  checkIn: PlainDate,
  others: readonly Stay[],
): { checkIn: PlainDate; checkOut: PlainDate } {
  const week = addDays(checkIn, DEFAULT_STAY_NIGHTS);
  const limit = latestCheckOut(others, checkIn);
  return { checkIn, checkOut: limit !== null && limit < week ? limit : week };
}

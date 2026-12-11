import { addDays, monthBounds, toEpochDay, type PlainDate, type YearMonth } from "@/lib/dates";

import { bookingOnNight } from "./booking";
import type { Booking } from "./model";

/** Enough for any month: one starting on Sunday with 31 days spans six weeks. */
const WEEKS = 6;

type GridBooking = Pick<Booking, "id" | "checkIn" | "checkOut">;

export type DayLabel<T> = {
  booking: T;
  /** The stay starts this afternoon (label begins mid-cell) vs. continues from last week. */
  startsHere: boolean;
  /** A turnover knot sits at mid-cell, so the label leaves room for it. */
  afterTurnover: boolean;
  /** Max label width as a percentage of one cell, so it never passes the bar or the row end. */
  maxWidthPct: number;
};

export type DayCell<T> = {
  date: PlainDate;
  day: number;
  /** 0 = Monday … 6 = Sunday. */
  column: number;
  inMonth: boolean;
  /** Booking that held last night — it occupies the morning half (until 10:00 on check-out day). */
  morning: T | null;
  /** Booking holding tonight — it occupies the afternoon half (from 15:00 on check-in day). */
  afternoon: T | null;
  /** Morning bar ends here (rounded right end). */
  morningEnds: boolean;
  /** Afternoon bar starts here (rounded left end). */
  afternoonStarts: boolean;
  /** One stay leaves and another arrives the same day. */
  turnover: boolean;
  /** Guest name shown on check-in day and repeated each Monday while the stay continues. */
  label: DayLabel<T> | null;
};

/**
 * Monday-first month grid where each day is split in morning and afternoon halves, as described
 * in spec §4.2. Always six weeks, so the calendar keeps its height when switching months.
 */
export function buildMonthGrid<T extends GridBooking>(
  month: YearMonth,
  bookings: readonly T[],
): DayCell<T>[][] {
  const { start, days } = monthBounds(month);
  const firstWeekday = (new Date(toEpochDay(start) * 86_400_000).getUTCDay() + 6) % 7;
  const gridStart = addDays(start, -firstWeekday);

  const grid: DayCell<T>[][] = [];
  for (let w = 0; w < WEEKS; w++) {
    const week: DayCell<T>[] = [];
    for (let column = 0; column < 7; column++) {
      const offset = w * 7 + column;
      const date = addDays(gridStart, offset);
      const morning = bookingOnNight(bookings, addDays(date, -1)) ?? null;
      const afternoon = bookingOnNight(bookings, date) ?? null;
      const turnover = morning !== null && afternoon !== null && morning.id !== afternoon.id;
      const startsHere = afternoon?.checkIn === date;

      let label: DayLabel<T> | null = null;
      if (afternoon && (startsHere || column === 0)) {
        const nightsLeft = toEpochDay(afternoon.checkOut) - toEpochDay(date);
        const cellsToRowEnd = 7 - column;
        label = {
          booking: afternoon,
          startsHere,
          afterTurnover: startsHere && turnover,
          maxWidthPct: startsHere
            ? Math.min(nightsLeft * 100, cellsToRowEnd * 100 - 50)
            : Math.min(nightsLeft * 100 + 50, cellsToRowEnd * 100),
        };
      }

      week.push({
        date,
        day: Number(date.slice(8, 10)),
        column,
        inMonth: offset >= firstWeekday && offset < firstWeekday + days,
        morning,
        afternoon,
        morningEnds: morning?.checkOut === date,
        afternoonStarts: startsHere,
        turnover,
        label,
      });
    }
    grid.push(week);
  }
  return grid;
}

/** Turnover days within a month (for the "Entradas" summary card). */
export function countTurnovers(month: YearMonth, bookings: readonly GridBooking[]): number {
  return buildMonthGrid(month, bookings)
    .flat()
    .filter((cell) => cell.inMonth && cell.turnover).length;
}

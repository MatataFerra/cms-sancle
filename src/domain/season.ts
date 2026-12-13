import { daysBetween, monthBounds } from "@/lib/dates";
import type { PlainDate, YearMonth } from "@/lib/dates";

/** Months (1-12) a season runs from and to, inclusive. Wraps the year when start > end. */
export type SeasonWindow = { startMonth: number; endMonth: number };

export const DEFAULT_SEASON_WINDOW: SeasonWindow = { startMonth: 11, endMonth: 3 };

/** `end` is exclusive, so a season can be passed straight to `periodFinance`. */
export type Season = { label: string; start: PlainDate; end: PlainDate; days: number };

const pad = (value: number) => String(value).padStart(2, "0");

/** The season containing `month`, or null when the month is outside the window. */
export function seasonFor(month: YearMonth, window: SeasonWindow): Season | null {
  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  const { startMonth, endMonth } = window;
  const wraps = startMonth > endMonth;

  let startYear: number;
  if (wraps) {
    if (monthNumber >= startMonth) startYear = year;
    else if (monthNumber <= endMonth) startYear = year - 1;
    else return null;
  } else {
    if (monthNumber < startMonth || monthNumber > endMonth) return null;
    startYear = year;
  }

  const endYear = wraps ? startYear + 1 : startYear;
  const start = `${String(startYear)}-${pad(startMonth)}-01` as PlainDate;
  const end = monthBounds(`${String(endYear)}-${pad(endMonth)}` as YearMonth).end;
  const label = wraps
    ? `Temporada ${String(startYear).slice(2)}/${String(endYear).slice(2)}`
    : `Temporada ${String(startYear)}`;

  return { label, start, end, days: daysBetween(start, end) };
}

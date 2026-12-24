import type { PlainDate } from "@/lib/dates";

import type { HouseEvent } from "./model";

/** By day, then by time; the ones without a time go first, since they may happen any moment. */
const byWhen = (a: HouseEvent, b: HouseEvent) =>
  a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");

export function eventsOn(events: readonly HouseEvent[], day: PlainDate): HouseEvent[] {
  return events.filter((e) => e.date === day).sort(byWhen);
}

export type DayEvents = { total: number; pending: number };

/** How many events each day has, for the month grid. */
export function eventsByDay(events: readonly HouseEvent[]): Map<PlainDate, DayEvents> {
  const days = new Map<PlainDate, DayEvents>();
  for (const { date, done } of events) {
    const day = days.get(date) ?? { total: 0, pending: 0 };
    days.set(date, { total: day.total + 1, pending: day.pending + (done ? 0 : 1) });
  }
  return days;
}

/** It happened and was going to cost money, but nobody loaded how much. */
export const missesExpense = (event: HouseEvent) =>
  event.done && event.plannedExpense !== null && event.expenseId === null;

/**
 * What's left to do: past events nobody marked as done, the ones whose expense is still
 * missing, then the next few.
 */
export function agenda(events: readonly HouseEvent[], today: PlainDate, upcoming = 6) {
  const pending = events.filter((e) => !e.done).sort(byWhen);
  return {
    overdue: pending.filter((e) => e.date < today),
    withoutExpense: events.filter(missesExpense).sort(byWhen),
    next: pending.filter((e) => e.date >= today).slice(0, upcoming),
  };
}

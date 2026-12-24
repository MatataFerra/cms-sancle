"use client";

import { agenda } from "@/domain/events";
import type { HouseEvent } from "@/domain/model";
import { useProperty } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import type { PlainDate } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";

import { EventCheck } from "./event-check";

/** What's coming at the house, with what nobody marked or loaded first. Hidden when there's nothing. */
export function UpcomingEvents({ onOpenDay }: { onOpenDay: (day: PlainDate) => void }) {
  const { data, today } = useProperty();
  const { overdue, withoutExpense, next } = agenda(data.events, today);
  if (overdue.length + withoutExpense.length + next.length === 0) return null;

  const row = (event: HouseEvent, warning?: string) => (
    <li key={event.id} className="flex items-center border-t border-line-soft">
      <EventCheck event={event} />
      <button
        type="button"
        onClick={() => {
          onOpenDay(event.date);
        }}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-subtle"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-ink">{event.title}</span>
          <span className="mt-0.5 block text-[13px] text-ink-3">
            {event.date === today ? "Hoy" : formatShortDate(event.date)}
            {event.time && ` · ${event.time} h`}
          </span>
        </span>
        <span
          className={cn(
            "rounded-full bg-warning-bg px-[9px] py-1 text-xs font-semibold text-warning-fg",
            !warning && "hidden",
          )}
        >
          {warning}
        </span>
      </button>
    </li>
  );

  return (
    <section
      aria-label="Próximos eventos"
      className="rounded-[22px] border border-line bg-card px-[22px] py-5"
    >
      <h2 className="mb-3 font-display text-xl font-bold">Próximos eventos</h2>
      <ul className="flex flex-col">
        {overdue.map((e) => row(e, "Sin marcar"))}
        {withoutExpense.map((e) => row(e, "Falta el gasto"))}
        {next.map((e) => row(e))}
      </ul>
    </section>
  );
}

"use client";

import { PencilIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useRepository } from "@/data/hooks";
import { eventsOn } from "@/domain/events";
import type { HouseEvent } from "@/domain/model";
import { useCan, useOriginLabel, useProperty } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import type { PlainDate } from "@/lib/dates";
import { formatLongDate } from "@/lib/format";

import { EventCheck } from "./event-check";
import { EventDialog } from "./event-dialog";

/** The day tapped in the calendar: its events and the way to add one. Tops the side panel. */
export function DayEvents({
  day,
  onOpenDay,
}: {
  day: PlainDate;
  onOpenDay: (day: PlainDate) => void;
}) {
  const { data } = useProperty();
  const canCreate = useCan("event:create");
  const events = eventsOn(data.events, day);
  const label = formatLongDate(day);

  return (
    <section
      aria-label={`Eventos del ${label}`}
      className="rounded-[22px] border border-line bg-card px-[22px] py-3"
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="font-display text-lg leading-tight font-bold first-letter:uppercase">
          {label}
        </h2>
        {canCreate && (
          <EventDialog
            day={day}
            onSaved={onOpenDay}
            trigger={
              <Button size="sm" className="flex-none">
                <PlusIcon size={14} /> Agendar
              </Button>
            }
          />
        )}
      </div>
      {events.length > 0 && (
        <ul className="mt-2 flex flex-col">
          {events.map((event) => (
            <EventRow key={event.id} event={event} onOpenDay={onOpenDay} />
          ))}
        </ul>
      )}
    </section>
  );
}

function EventRow({
  event,
  onOpenDay,
}: {
  event: HouseEvent;
  onOpenDay: (day: PlainDate) => void;
}) {
  const repository = useRepository();
  const canUpdate = useCan("event:update");
  const canDelete = useCan("event:delete");
  const origin = useOriginLabel()(event.id, "cargado");
  const iconButton =
    "flex size-11 flex-none items-center justify-center rounded-full text-ink-4 hover:bg-hover";

  return (
    <li className="flex items-start border-t border-line-soft py-1.5">
      <span className="-ml-3">
        <EventCheck event={event} />
      </span>
      <span className="min-w-0 flex-1 py-[11px]">
        <span
          className={cn(
            "block text-[15px] leading-snug font-semibold break-words",
            event.done ? "text-ink-4 line-through" : "text-ink",
          )}
        >
          {event.time && <span className="mr-1.5 tabular-nums">{event.time}</span>}
          {event.title}
        </span>
        {event.notes && (
          <span className="mt-0.5 block text-[13px] break-words whitespace-pre-line text-ink-3">
            {event.notes}
          </span>
        )}
        {origin && <span className="mt-0.5 block text-xs text-ink-4">{origin}</span>}
      </span>
      <span className="-mr-3 flex">
        {canUpdate && (
          <EventDialog
            day={event.date}
            event={event}
            onSaved={onOpenDay}
            trigger={
              <button
                type="button"
                aria-label={`Editar ${event.title}`}
                className={cn(iconButton, "hover:text-ink")}
              >
                <PencilIcon size={15} />
              </button>
            }
          />
        )}
        {canDelete && (
          <ConfirmDialog
            trigger={
              <button
                type="button"
                aria-label={`Eliminar ${event.title}`}
                className={cn(iconButton, "-ml-2 hover:text-danger-fg")}
              >
                ×
              </button>
            }
            title="¿Eliminar el evento?"
            description="Sale del calendario para todos los que ven la propiedad."
            details={event.title}
            confirmLabel="Eliminar evento"
            pendingLabel="Eliminando…"
            onConfirm={() => repository.deleteEvent(event.id)}
          />
        )}
      </span>
    </li>
  );
}

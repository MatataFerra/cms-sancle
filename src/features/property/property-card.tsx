import Link from "next/link";

import type { OutlookStay, PropertySummary } from "@/data/types";
import { OUTLOOK_DAYS } from "@/domain/property-outlook";
import { cn } from "@/lib/cn";
import { addDays, type PlainDate } from "@/lib/dates";
import { formatDayMonth, formatMoney, formatShortDate, plural } from "@/lib/format";
import { routes } from "@/lib/routes";

import { PropertyPhoto } from "./property-photo";

const TIDE = {
  rented: "bg-tide-rented",
  owner: "bg-tide-owner",
  free: "bg-tide-free",
} as const;

/**
 * A property as a ticket (same shape as the booking detail): what's happening today on top,
 * the coming nights as a tide on the stub.
 */
export function PropertyCard({ property, today }: { property: PropertySummary; today: PlainDate }) {
  const rentedNights = property.nights.filter((n) => n === "rented").length;
  return (
    <Link
      href={routes.calendar(property.slug)}
      className="group relative flex h-full flex-col rounded-card border border-line bg-card text-ink no-underline transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-positive"
    >
      <div className="flex flex-1 flex-col gap-5 px-6 pt-6 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-[26px] leading-[1.1] font-extrabold tracking-[-0.02em] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
              {property.name}
            </h2>
            {property.description && (
              <p className="mt-1.5 line-clamp-2 text-sm text-ink-3">{property.description}</p>
            )}
          </div>
          {property.role === "admin" && (
            <span className="shrink-0 rounded-full bg-neutral-chip px-2.5 py-1 text-xs font-semibold text-neutral-chip-fg">
              Administrás
            </span>
          )}
        </div>

        <dl className="grid gap-3 text-sm">
          <Tonight stay={property.tonight} />
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink-3">Próxima entrada</dt>
            <dd className="min-w-0 truncate text-right font-semibold">
              {property.nextArrival
                ? `${formatShortDate(property.nextArrival.checkIn)} · ${property.nextArrival.guest}`
                : "Sin reservas"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Tear line with side bites, like the booking ticket. */}
      <div className="relative">
        <span className="absolute top-1/2 -left-px size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-r border-line bg-page" />
        <span className="absolute top-1/2 -right-px size-[18px] translate-x-1/2 -translate-y-1/2 rounded-full border-l border-line bg-page" />
      </div>

      {/* The stub: the photo, when there is one, sits behind it under a veil of the stub's
          own color, so every card keeps the same shape and the numbers stay readable. */}
      <div className="relative mx-px mb-px overflow-hidden rounded-b-[calc(var(--radius-card)-1px)] bg-inverse text-on-inverse">
        {property.photoId && (
          <>
            <PropertyPhoto
              property={property}
              className="absolute inset-0 size-full transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-b from-inverse/45 via-inverse/80 via-50% to-inverse to-80%"
            />
          </>
        )}
        <div className="relative px-6 pt-5 pb-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display text-[28px] leading-none font-extrabold">
              {Math.round(property.occupancy * 100)}%
            </span>
            <span className="text-[13px] text-on-inverse-muted">
              {rentedNights} de {OUTLOOK_DAYS} noches alquiladas
            </span>
          </div>
          <div
            className="mt-3 flex h-2.5 gap-0.5"
            role="img"
            aria-label={`Próximos ${String(OUTLOOK_DAYS)} días: ${String(rentedNights)} noches alquiladas`}
          >
            {property.nights.map((kind, i) => (
              <span key={i} className={cn("flex-1 rounded-[2px]", TIDE[kind])} />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-on-inverse-muted">
            <span>Hoy</span>
            <span>{formatDayMonth(addDays(today, OUTLOOK_DAYS - 1))}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-dashed border-ticket-rule pt-3.5 text-[13px]">
            <span className="text-ticket-soft">
              {property.upcomingStays === 0
                ? "Sin estadías por delante"
                : plural(property.upcomingStays, "estadía por delante", "estadías por delante")}
            </span>
            {property.receivable !== null && (
              <span
                className={
                  property.receivable > 0
                    ? "font-semibold text-on-inverse-accent"
                    : "text-ticket-soft"
                }
              >
                {property.receivable > 0
                  ? `Por cobrar ${formatMoney(property.receivable, property.currency)}`
                  : "Todo cobrado"}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function Tonight({ stay }: { stay: OutlookStay | null }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-3">Hoy</dt>
      <dd className="flex min-w-0 items-center justify-end gap-2 text-right font-semibold">
        <span
          aria-hidden="true"
          className={cn(
            "size-2 shrink-0 rounded-full",
            !stay ? "bg-line-strong" : stay.ownerUse ? "bg-tide-owner" : "bg-accent",
          )}
        />
        <span className="truncate">
          {!stay
            ? "Libre"
            : stay.ownerUse
              ? `Uso propio hasta el ${formatDayMonth(stay.checkOut)}`
              : `${stay.guest} hasta el ${formatDayMonth(stay.checkOut)}`}
        </span>
      </dd>
    </div>
  );
}

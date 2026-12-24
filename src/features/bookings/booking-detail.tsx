"use client";

import Link from "next/link";

import { PencilIcon, SwapIcon, TrashIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button, buttonClass } from "@/components/ui/button";
import { useRepository } from "@/data/hooks";
import { adjacentStays, bookingBalance, bookingTotal, nights } from "@/domain/booking";
import { CATEGORY_LABEL, CATEGORY_TEXT } from "@/features/expenses/expense-style";
import { stayIncidents } from "@/domain/expense-stay";
import type { Booking } from "@/domain/model";
import { formatHours, turnoverGapHours } from "@/domain/property-settings";
import {
  useCan,
  useGuestName,
  useMoney,
  useOriginLabel,
  useProperty,
} from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { YearMonth } from "@/lib/dates";

import { bookingBarClass, StatusChip } from "./booking-style";
import { ColorSwatches } from "./color-swatches";
import { DocumentsSection } from "./documents-section";
import { PaymentsSection } from "./payments-section";

export function BookingDetail({
  booking,
  month,
  onDeleted,
}: {
  booking: Booking;
  month: YearMonth;
  onDeleted: () => void;
}) {
  const money = useMoney();
  const { property, data } = useProperty();
  const origin = useOriginLabel()(booking.id, "cargada");
  const gapHours = turnoverGapHours(property.checkOutTime, property.checkInTime);
  const repository = useRepository();
  const guestName = useGuestName();
  const canUpdate = useCan("booking:update");
  const canDelete = useCan("booking:delete");

  const ownerUse = booking.status === "owner_use";
  const contact = data.contacts.find((c) => c.id === booking.contactId);
  const n = nights(booking);
  const total = bookingTotal(booking);
  const { before, after } = adjacentStays(booking, data.bookings);
  const { incidents, ownerCost } = stayIncidents(booking, data.bookings, data.expenses);
  const documents = data.documents.filter((d) => d.bookingId === booking.id);

  return (
    <article className="overflow-hidden rounded-[22px] border border-line bg-card">
      <div className={cn("h-2", bookingBarClass(booking))} />
      <div className="flex flex-col gap-2.5 px-[22px] py-[18px]">
        <div className="flex items-center justify-between gap-2.5">
          <StatusChip status={booking.status} />
          {canUpdate && (
            <Link
              href={routes.editBooking(property.slug, booking.id, month)}
              scroll={false}
              className={buttonClass({ variant: "outline", size: "sm", className: "no-underline" })}
            >
              <PencilIcon size={14} />
              Editar
            </Link>
          )}
        </div>
        <h2 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">
          {guestName(booking)}
        </h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-2">
          <span>{ownerUse ? "Bloqueo del calendario" : `${String(booking.guests)} personas`}</span>
          {contact?.phone && <a href={`tel:${contact.phone}`}>{contact.phone}</a>}
          {booking.code && <span className="text-ink-4">Reserva {booking.code}</span>}
        </div>
        {ownerUse ? (
          <div className="flex items-center gap-2 text-[13px] text-ink-2">
            <span className="h-3.5 w-[22px] rounded-[7px] stripes-owner" />
            Color fijo de uso propio, reservado para vos
          </div>
        ) : (
          <div className="mt-1 flex items-center gap-2.5">
            <span className="text-[13px] text-ink-2">Color</span>
            <ColorSwatches
              size="sm"
              value={booking.color}
              disabled={!canUpdate}
              onChange={(color) => void repository.setBookingColor(booking.id, color)}
            />
          </div>
        )}
      </div>

      {/* Ticket: ENTRA / N noches / SALE with a dashed tear line and side "bites". */}
      <div className="@container relative mx-[22px] rounded-2xl bg-inverse text-on-inverse">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 px-3.5 py-4 @min-[360px]:gap-2.5 @min-[360px]:px-[18px]">
          <TicketDate
            label="Entra"
            date={formatShortDate(booking.checkIn)}
            time={`${property.checkInTime} h`}
          />
          <div className="rounded-full border border-dashed border-ticket-dash px-2 py-1.5 text-center text-xs @min-[270px]:whitespace-nowrap @min-[360px]:px-2.5">
            {n} {n === 1 ? "noche" : "noches"}
          </div>
          <TicketDate
            label="Sale"
            date={formatShortDate(booking.checkOut)}
            time={`${property.checkOutTime} h`}
            align="right"
          />
        </div>
        <div className="mx-3.5 border-t-2 border-dashed border-ticket-rule" />
        <span className="absolute top-[84px] -left-[9px] size-[18px] rounded-full bg-card" />
        <span className="absolute top-[84px] -right-[9px] size-[18px] rounded-full bg-card" />
        <div className="flex justify-between gap-2.5 px-[18px] pt-3.5 text-[13px] text-ticket-soft">
          <span>
            {ownerUse
              ? "Sin cobro"
              : booking.customTotal !== null
                ? `Tarifa ${money.format(booking.nightlyRate)} × ${String(n)} = ${money.format(booking.nightlyRate * n)}`
                : `${money.format(booking.nightlyRate)} por noche × ${String(n)} noches`}
          </span>
          {!ownerUse && booking.customTotal !== null && (
            <span className="text-on-inverse-accent">Total personalizado</span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2.5 px-[18px] pt-2.5 pb-4">
          <TicketAmount label="Total" value={ownerUse ? "—" : money.format(total)} />
          <TicketAmount
            label="Seña"
            value={
              ownerUse
                ? "—"
                : booking.status === "deposit_pending"
                  ? "Pendiente"
                  : money.format(booking.deposit)
            }
          />
          <TicketAmount
            label="Saldo al entrar"
            value={ownerUse ? "—" : money.format(bookingBalance(booking))}
            highlight
          />
        </div>
      </div>

      {origin && <p className="mx-[22px] mt-3 text-[13px] text-ink-3">{origin}</p>}

      {before && (
        <Notice>
          Recambio al entrar: ese día {guestName(before)} deja {property.name} a las{" "}
          {property.checkOutTime}.{" "}
          {gapHours > 0
            ? `Quedan ${formatHours(gapHours)} para limpieza antes de las ${property.checkInTime}.`
            : `La entrada es a las ${property.checkInTime}.`}
        </Notice>
      )}
      {after && (
        <Notice>
          Recambio al salir: {guestName(after)} entra el mismo día a las {property.checkInTime}. La
          salida a las {property.checkOutTime} no se puede extender.
        </Notice>
      )}

      {!ownerUse && <PaymentsSection booking={booking} payments={data.payments} />}

      {booking.notes && (
        <p className="mx-[22px] mt-3 rounded-xl bg-page px-3.5 py-3 text-sm leading-normal text-ink-2">
          {booking.notes}
        </p>
      )}

      {incidents.length > 0 && (
        <div className="mx-[22px] mt-3 flex flex-col gap-2 rounded-xl border border-warning-line px-3.5 py-3">
          <div className="flex justify-between text-[13px] font-semibold">
            <span>Durante esta estadía</span>
            <span className="text-warning-fg">{money.format(ownerCost)} a tu cargo</span>
          </div>
          {incidents.map((expense) => (
            <div key={expense.id} className="flex items-center gap-2 text-[13px] text-ink-2">
              <span
                className={cn(
                  "size-2 flex-none rounded-full bg-current",
                  CATEGORY_TEXT[expense.category],
                )}
                title={CATEGORY_LABEL[expense.category]}
              />
              <span className="flex-1">{expense.description}</span>
              <span>
                {expense.amount === 0
                  ? "sin costo"
                  : `${expense.chargedToGuest ? "cobrado " : "− "}${money.format(expense.amount)}`}
              </span>
            </div>
          ))}
        </div>
      )}

      {ownerUse ? (
        <p className="mx-[22px] mt-[18px] text-sm text-ink-3">
          Bloqueo de uso propio: no lleva cobro ni documentación.
        </p>
      ) : (
        <DocumentsSection key={booking.id} bookingId={booking.id} documents={documents} />
      )}

      {canDelete && (
        <div className="flex justify-end px-[22px] pt-2 pb-[18px]">
          <ConfirmDialog
            trigger={
              <Button variant="danger" size="sm">
                <TrashIcon size={14} />
                Eliminar reserva
              </Button>
            }
            title="¿Eliminar la reserva?"
            description="Se borran también sus pagos y documentos. No se puede deshacer."
            details={
              <>
                <div className="font-semibold">{guestName(booking)}</div>
                <div className="text-[13px] text-ink-3">
                  {formatShortDate(booking.checkIn)} → {formatShortDate(booking.checkOut)} · {n}{" "}
                  {n === 1 ? "noche" : "noches"}
                </div>
              </>
            }
            confirmLabel="Eliminar reserva"
            pendingLabel="Eliminando…"
            onConfirm={async () => {
              await repository.deleteBooking(booking.id);
              onDeleted();
            }}
          />
        </div>
      )}
    </article>
  );
}

function TicketDate({
  label,
  date,
  time,
  align = "left",
}: {
  label: string;
  date: string;
  time: string;
  align?: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : undefined}>
      <div className="text-[11px] tracking-[0.1em] text-on-inverse-muted uppercase">{label}</div>
      {/* Shrinks with the ticket so both dates fit; the fixed line keeps the side bites aligned. */}
      <div className="mt-1 font-display text-[13px] leading-[28.5px] font-bold whitespace-nowrap @min-[270px]:text-[15px] @min-[310px]:text-[17px] @min-[360px]:text-[19px]">
        {date}
      </div>
      <div className="text-xs text-on-inverse-muted">{time}</div>
    </div>
  );
}

function TicketAmount({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <div className="text-[11px] tracking-[0.08em] text-on-inverse-muted uppercase">{label}</div>
      <div
        className={cn("mt-[3px] text-base font-semibold", highlight && "text-on-inverse-accent")}
      >
        {value}
      </div>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-[22px] mt-3 flex items-start gap-2.5 rounded-xl bg-notice-bg px-3 py-2.5 text-[13px] leading-[1.45] text-notice-fg">
      <SwapIcon size={16} className="mt-px flex-none text-cat-damage" />
      <span>{children}</span>
    </div>
  );
}

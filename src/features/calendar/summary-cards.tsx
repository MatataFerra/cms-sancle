import { bookingOnNight, isGuestBooking } from "@/domain/booking";
import type { PeriodFinance } from "@/domain/finance";
import type { Booking } from "@/domain/model";
import { addDays, monthBounds, type YearMonth } from "@/lib/dates";
import { useMoney } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formatMonthName } from "@/lib/format";

const card = "rounded-card-sm px-5 py-[18px]";
const label = "section-label";

export function SummaryCards({
  month,
  finance,
  season,
  bookings,
  nextArrival,
  arrivals,
  turnovers,
  showFinance,
}: {
  month: YearMonth;
  finance: PeriodFinance;
  season: { label: string; finance: PeriodFinance } | null;
  bookings: readonly Booking[];
  nextArrival: { date: string; who: string } | null;
  arrivals: readonly Booking[];
  turnovers: number;
  showFinance: boolean;
}) {
  const money = useMoney();
  const monthName = formatMonthName(month);
  const { start, days } = monthBounds(month);

  return (
    <section
      aria-label="Resumen del mes"
      className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3.5"
    >
      <div className={cn(card, "flex flex-col gap-2.5 bg-inverse text-on-inverse")}>
        <div className={cn(label, "text-on-inverse-muted")}>Ocupación de {monthName}</div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-[40px] leading-none font-extrabold">
            {Math.round(finance.occupancy * 100)}%
          </span>
          <span className="text-[13px] text-on-inverse-muted">
            {finance.rentedNights} de {days} noches
          </span>
        </div>
        {/* Tide bar (spec §3): one stroke per night — rented, owner use or free. */}
        <div className="flex h-2.5 gap-0.5" aria-hidden="true">
          {Array.from({ length: days }, (_, i) => {
            const booking = bookingOnNight(bookings, addDays(start, i));
            return (
              <span
                key={i}
                className={cn(
                  "flex-1 rounded-[2px]",
                  !booking
                    ? "bg-tide-free"
                    : isGuestBooking(booking)
                      ? "bg-tide-rented"
                      : "bg-tide-owner",
                )}
              />
            );
          })}
        </div>
        {season && (
          <div className="text-[13px] text-on-inverse-muted">
            {season.label} · {Math.round(season.finance.occupancy * 100)}% (
            {season.finance.rentedNights}/{season.finance.days})
          </div>
        )}
      </div>

      {showFinance && (
        <div className={cn(card, "border border-net-line bg-net-bg")}>
          <div className={cn(label, "text-positive-fg")}>Neto de {monthName}</div>
          <div className="mt-2.5 font-display text-[34px] leading-tight font-extrabold text-ink">
            {money.signed(finance.net)}
          </div>
          <div className="mt-1.5 text-[13px] text-net-fg">
            {money.format(finance.income)} cobrado − {money.format(finance.expenses)} gastos
          </div>
          {finance.receivable > 0 && (
            <div className="mt-1 text-[13px] font-semibold text-warning-fg">
              Por cobrar {money.format(finance.receivable)}
            </div>
          )}
          {season && (
            <div className="mt-1 text-[13px] text-net-fg">
              {season.label} · {money.signed(season.finance.net)} neto
            </div>
          )}
        </div>
      )}

      <div className={cn(card, "border border-line bg-card")}>
        <div className={cn(label, "text-ink-4")}>Próxima entrada</div>
        <div className="mt-2.5 font-display text-[22px] font-bold">
          {nextArrival ? nextArrival.date : "Sin entradas"}
        </div>
        <div className="mt-1 text-sm text-ink-3">
          {nextArrival ? nextArrival.who : "No hay reservas próximas"}
        </div>
      </div>

      <div className={cn(card, "border border-line bg-card")}>
        <div className={cn(label, "text-ink-4")}>Entradas en {monthName}</div>
        <div className="mt-2.5 font-display text-[40px] leading-none font-extrabold">
          {arrivals.length}
        </div>
        <div className="mt-1.5 text-sm text-ink-3">
          {turnovers} {turnovers === 1 ? "recambio" : "recambios"} ·{" "}
          {arrivals.filter((b) => b.status === "deposit_pending").length} con seña pendiente
        </div>
      </div>
    </section>
  );
}

import { bookingTotal, nights } from "@/domain/booking";
import type { Booking } from "@/domain/model";
import { BOOKING_BG, StatusChip } from "@/features/bookings/booking-style";
import { useMoney } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formatMonthAbbr, formatShortDate } from "@/lib/format";

export function UpcomingStays({
  stays,
  dueOf,
  selectedId,
  guestName,
  onPick,
}: {
  stays: readonly Booking[];
  /** What the guest still owes. */
  dueOf: (booking: Booking) => number;
  selectedId: string | null;
  guestName: (booking: Booking) => string;
  onPick: (booking: Booking) => void;
}) {
  const money = useMoney();
  return (
    <section
      aria-label="Próximas estadías"
      className="rounded-[22px] border border-line bg-card px-[22px] py-5"
    >
      <h2 className="mb-3 font-display text-xl font-bold">Próximas estadías</h2>
      {stays.length === 0 ? (
        <p className="text-sm text-ink-3">
          No hay estadías próximas. Tocá un día libre del calendario para cargar una.
        </p>
      ) : (
        <div className="flex flex-col">
          {stays.map((stay) => {
            const ownerUse = stay.status === "owner_use";
            return (
              <button
                key={stay.id}
                type="button"
                onClick={() => {
                  onPick(stay);
                }}
                className={cn(
                  "flex min-h-14 flex-wrap items-center gap-3.5 rounded-xl border-t border-line-soft px-2.5 py-3 text-left transition-colors hover:bg-subtle",
                  stay.id === selectedId && "bg-selected",
                )}
              >
                <span
                  className={cn(
                    "w-1.5 flex-none self-stretch rounded-[3px]",
                    ownerUse ? "stripes-owner" : BOOKING_BG[stay.color],
                  )}
                />
                <span className="w-[46px] flex-none text-center">
                  <span className="block font-display text-[22px] leading-none font-extrabold text-ink">
                    {Number(stay.checkIn.slice(8))}
                  </span>
                  <span className="mt-[3px] block text-[11px] tracking-[0.08em] text-ink-4 uppercase">
                    {formatMonthAbbr(stay.checkIn)}
                  </span>
                </span>
                <span className="min-w-0 flex-[1_1_200px]">
                  <span className="block text-[15px] font-semibold text-ink">
                    {guestName(stay)}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-ink-3">
                    {formatShortDate(stay.checkIn)} → {formatShortDate(stay.checkOut)} ·{" "}
                    {nights(stay)} noches ·{" "}
                    {ownerUse ? "bloqueo" : `${String(stay.guests)} personas`}
                  </span>
                </span>
                <span className="min-w-24 text-right text-sm font-semibold text-ink">
                  {ownerUse ? "—" : money.format(bookingTotal(stay))}
                  {!ownerUse && dueOf(stay) > 0 && (
                    <span className="block text-xs font-medium text-warning-fg">
                      Falta {money.format(dueOf(stay))}
                    </span>
                  )}
                </span>
                <StatusChip status={stay.status} />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

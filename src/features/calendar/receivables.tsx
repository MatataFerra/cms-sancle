import type { Booking } from "@/domain/model";
import type { Receivable } from "@/domain/payments";
import { BOOKING_BG } from "@/features/bookings/booking-style";
import { useMoney } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";

/** Every stay that still owes money, so no balance gets lost (oldest first). */
export function Receivables({
  items,
  selectedId,
  guestName,
  onPick,
}: {
  items: readonly Receivable[];
  selectedId: string | null;
  guestName: (booking: Booking) => string;
  onPick: (booking: Booking) => void;
}) {
  const money = useMoney();
  if (items.length === 0) return null;
  const total = items.reduce((sum, r) => sum + r.due, 0);

  return (
    <section
      aria-label="Por cobrar"
      className="rounded-[22px] border border-warning-line bg-card px-[22px] py-5"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Por cobrar</h2>
        <span className="text-sm font-semibold text-warning-fg">{money.format(total)}</span>
      </div>
      <div className="flex flex-col">
        {items.map(({ booking, due, overdue }) => (
          <button
            key={booking.id}
            type="button"
            onClick={() => {
              onPick(booking);
            }}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-xl border-t border-line-soft px-2.5 py-2.5 text-left transition-colors hover:bg-subtle",
              booking.id === selectedId && "bg-selected",
            )}
          >
            <span
              className={cn(
                "w-1.5 flex-none self-stretch rounded-[3px]",
                BOOKING_BG[booking.color],
              )}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-ink">
                {guestName(booking)}
              </span>
              <span className="block text-[13px] text-ink-3">
                {formatShortDate(booking.checkIn)} → {formatShortDate(booking.checkOut)}
                {booking.status === "deposit_pending" && " · falta la seña"}
              </span>
            </span>
            {overdue && (
              <span className="rounded-full bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-fg">
                Ya entró
              </span>
            )}
            <span className="min-w-24 text-right text-sm font-semibold text-ink">
              {money.format(due)}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

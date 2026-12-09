import { SwapIcon } from "@/components/icons";
import type { DayCell } from "@/domain/calendar-grid";
import type { Booking } from "@/domain/model";
import { bookingBarClass, bookingTextColor } from "@/features/bookings/booking-style";
import { cn } from "@/lib/cn";
import type { PlainDate } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const SELECTED_RING = "shadow-[inset_0_-3px_0_rgb(16_40_46/0.6)]";

export function MonthGrid({
  grid,
  today,
  selectedId,
  guestName,
  times = { checkInTime: "15:00", checkOutTime: "10:00" },
  onPickDay,
}: {
  grid: DayCell<Booking>[][];
  today: PlainDate;
  selectedId: string | null;
  guestName: (booking: Booking) => string;
  /** The property's check-in and check-out times, for the turnover tooltip. */
  times?: { checkInTime: string; checkOutTime: string };
  onPickDay: (cell: DayCell<Booking>) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-7 pb-2 text-xs font-semibold tracking-[0.06em] text-ink-4 uppercase">
          {WEEKDAYS.map((day) => (
            <span key={day} className="pl-2.5">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 border-t border-track">
          {grid.flat().map((cell) => (
            <DayButton
              key={cell.date}
              cell={cell}
              isToday={cell.date === today}
              selectedId={selectedId}
              guestName={guestName}
              times={times}
              onPick={onPickDay}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DayButton({
  cell,
  isToday,
  selectedId,
  guestName,
  times,
  onPick,
}: {
  cell: DayCell<Booking>;
  isToday: boolean;
  selectedId: string | null;
  guestName: (booking: Booking) => string;
  times: { checkInTime: string; checkOutTime: string };
  onPick: (cell: DayCell<Booking>) => void;
}) {
  const { morning, afternoon, label, turnover } = cell;
  const occupant = afternoon ?? morning;
  const aria = `${formatShortDate(cell.date)}${
    turnover && morning && afternoon
      ? `, recambio: sale ${guestName(morning)}, entra ${guestName(afternoon)}`
      : occupant
        ? `, ${guestName(occupant)}`
        : ", libre"
  }`;

  return (
    <button
      type="button"
      onClick={() => {
        onPick(cell);
      }}
      className={cn(
        "relative h-[92px] border-r border-b border-r-line-soft border-b-track p-0 text-left transition-colors hover:bg-hover",
        cell.inMonth ? "bg-card" : "bg-outside",
      )}
    >
      {/* The cell reads as one sentence; the drawn parts below are hidden from screen readers. */}
      <span className="sr-only">{aria}</span>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-2 left-2 flex size-7 items-center justify-center rounded-full text-sm font-semibold",
          isToday
            ? "bg-accent-strong text-on-accent"
            : cell.inMonth
              ? "text-ink"
              : "text-day-outside",
        )}
      >
        {cell.day}
      </span>

      {/* Morning half (until check-out) + afternoon half (from check-in). */}
      <span aria-hidden="true" className="absolute right-[-1px] bottom-4 left-0 flex h-7">
        <span
          className={cn(
            "flex-1",
            morning && bookingBarClass(morning),
            morning?.id === selectedId && SELECTED_RING,
            cell.morningEnds && "mr-[5px] rounded-r-[14px]",
          )}
        />
        <span
          className={cn(
            "flex-1",
            afternoon && bookingBarClass(afternoon),
            afternoon?.id === selectedId && SELECTED_RING,
            cell.afternoonStarts && "ml-[5px] rounded-l-[14px]",
          )}
        />
      </span>

      {label && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 z-[2] h-7 truncate pl-2.5 text-[13px] leading-7 font-semibold"
          style={{
            left: label.startsHere
              ? label.afterTurnover
                ? "calc(50% + 12px)"
                : "calc(50% + 5px)"
              : 0,
            maxWidth: `calc(${String(label.maxWidthPct)}% - ${label.afterTurnover ? "21px" : "14px"})`,
            color: bookingTextColor(label.booking),
          }}
        >
          {guestName(label.booking)}
        </span>
      )}

      {turnover && morning && afternoon && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-11 left-[calc(50%-1px)] w-0.5 turnover-rule"
          />
          <span
            aria-hidden="true"
            title={`Recambio: sale ${guestName(morning)} ${times.checkOutTime} · entra ${guestName(afternoon)} ${times.checkInTime}`}
            className="absolute bottom-[18px] left-[calc(50%-12px)] z-[3] flex size-6 items-center justify-center rounded-full bg-white shadow-[0_0_0_2px_var(--color-accent),0_2px_6px_rgb(16_40_46/0.25)]"
          >
            <SwapIcon size={12} strokeWidth={3} className="text-cat-damage" />
          </span>
        </>
      )}
    </button>
  );
}

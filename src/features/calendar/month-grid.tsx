import { useState } from "react";

import { SwapIcon } from "@/components/icons";
import type { DayCell } from "@/domain/calendar-grid";
import type { Booking } from "@/domain/model";
import { bookingBarClass, bookingTextColor } from "@/features/bookings/booking-style";
import type { DraftRange } from "@/features/bookings/draft-range";
import { cn } from "@/lib/cn";
import type { PlainDate, YearMonth } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
/** Thin outline of the selected stay: top and bottom edges on every half, plus its two ends. */
const SELECTED_EDGES =
  "shadow-[inset_0_1.5px_0_var(--color-stay-outline),inset_0_-1.5px_0_var(--color-stay-outline)]";
const SELECTED_START =
  "shadow-[inset_0_1.5px_0_var(--color-stay-outline),inset_0_-1.5px_0_var(--color-stay-outline),inset_1.5px_0_0_var(--color-stay-outline)]";
const SELECTED_END =
  "shadow-[inset_0_1.5px_0_var(--color-stay-outline),inset_0_-1.5px_0_var(--color-stay-outline),inset_-1.5px_0_0_var(--color-stay-outline)]";

function selectedHalf(isStart: boolean, isEnd: boolean) {
  if (isStart) return SELECTED_START;
  if (isEnd) return SELECTED_END;
  return SELECTED_EDGES;
}

/** The form's dates, drawn as a dashed stay: the afternoon of check-in to the morning of check-out. */
const DRAFT_HALF = "border-y-[1.5px] border-dashed border-accent/70 bg-accent/10";

export function MonthGrid({
  month,
  grid,
  today,
  selectedId,
  draft = null,
  guestName,
  times = { checkInTime: "15:00", checkOutTime: "10:00" },
  onPickDay,
}: {
  month: YearMonth;
  grid: DayCell<Booking>[][];
  today: PlainDate;
  selectedId: string | null;
  /** Dates the side form is holding (new or edited stay), drawn over the month. */
  draft?: DraftRange | null;
  guestName: (booking: Booking) => string;
  /** The property's check-in and check-out times, for the turnover tooltip. */
  times?: { checkInTime: string; checkOutTime: string };
  onPickDay: (cell: DayCell<Booking>) => void;
}) {
  // Which way the month moved, so the new grid slides in from that side. Nothing on first render.
  const [shownMonth, setShownMonth] = useState(month);
  const [direction, setDirection] = useState<"next" | "prev" | null>(null);
  if (month !== shownMonth) {
    setShownMonth(month);
    setDirection(month > shownMonth ? "next" : "prev");
  }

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
        <div
          key={month}
          className={cn(
            "grid grid-cols-7 border-t border-track",
            direction === "next" && "motion-safe:animate-month-next",
            direction === "prev" && "motion-safe:animate-month-prev",
          )}
        >
          {grid.flat().map((cell) => (
            <DayButton
              key={cell.date}
              cell={cell}
              isToday={cell.date === today}
              selectedId={selectedId}
              draft={draft}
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
  draft,
  guestName,
  times,
  onPick,
}: {
  cell: DayCell<Booking>;
  isToday: boolean;
  selectedId: string | null;
  draft: DraftRange | null;
  guestName: (booking: Booking) => string;
  times: { checkInTime: string; checkOutTime: string };
  onPick: (cell: DayCell<Booking>) => void;
}) {
  const { morning, afternoon, label, turnover } = cell;
  const occupant = afternoon ?? morning;
  const draftMorning = draft !== null && draft.checkIn < cell.date && cell.date <= draft.checkOut;
  const draftAfternoon = draft !== null && draft.checkIn <= cell.date && cell.date < draft.checkOut;
  // Tinted from check-in through check-out day: the guest is still there that morning.
  const inSelection =
    draftMorning ||
    draftAfternoon ||
    (selectedId !== null && (morning?.id === selectedId || afternoon?.id === selectedId));
  const draftNote =
    draft?.checkIn === cell.date
      ? ", entrada de la reserva que estás cargando"
      : draft?.checkOut === cell.date
        ? ", salida de la reserva que estás cargando"
        : draftAfternoon
          ? ", noche de la reserva que estás cargando"
          : "";
  const aria = `${formatShortDate(cell.date)}${
    turnover && morning && afternoon
      ? `, recambio: sale ${guestName(morning)}, entra ${guestName(afternoon)}`
      : occupant
        ? `, ${guestName(occupant)}`
        : ", libre"
  }${draftNote}`;

  return (
    <button
      type="button"
      onClick={() => {
        onPick(cell);
      }}
      aria-current={draft?.checkIn === cell.date ? "date" : undefined}
      className={cn(
        "relative h-[92px] border-r border-b border-r-line-soft border-b-track p-0 text-left transition-colors duration-200 ease-out hover:bg-hover",
        inSelection ? "bg-selected" : cell.inMonth ? "bg-card" : "bg-outside",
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
            : draft?.checkIn === cell.date
              ? "bg-ink text-page"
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
            "flex-1 transition-shadow duration-200 ease-out",
            morning && bookingBarClass(morning),
            morning !== null && morning.id === selectedId && selectedHalf(false, cell.morningEnds),
            cell.morningEnds && "mr-[5px] rounded-r-[14px]",
          )}
        />
        <span
          className={cn(
            "flex-1 transition-shadow duration-200 ease-out",
            afternoon && bookingBarClass(afternoon),
            afternoon !== null &&
              afternoon.id === selectedId &&
              selectedHalf(cell.afternoonStarts, false),
            cell.afternoonStarts && "ml-[5px] rounded-l-[14px]",
          )}
        />
      </span>

      {(draftMorning || draftAfternoon) && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[-1px] bottom-4 left-0 z-[1] flex h-7 motion-safe:animate-appear"
        >
          <span
            className={cn(
              "flex-1",
              draftMorning && DRAFT_HALF,
              draftMorning &&
                draft.checkOut === cell.date &&
                "mr-[5px] rounded-r-[14px] border-r-[1.5px]",
            )}
          />
          <span
            className={cn(
              "flex-1",
              draftAfternoon && DRAFT_HALF,
              draftAfternoon &&
                draft.checkIn === cell.date &&
                "ml-[5px] rounded-l-[14px] border-l-[1.5px]",
            )}
          />
        </span>
      )}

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

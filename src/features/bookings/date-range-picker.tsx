"use client";

import { Popover } from "@base-ui/react/popover";
import { useState, type KeyboardEvent, type ReactNode } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import type { Stay } from "@/domain/booking";
import { dayState, monthWeeks, selectDate, type RangeSelection } from "@/domain/date-range";
import { cn } from "@/lib/cn";
import {
  addDays,
  daysBetween,
  formatYearMonth,
  monthBounds,
  shiftYearMonth,
  yearMonthOf,
  type PlainDate,
  type YearMonth,
} from "@/lib/dates";
import { formatDayMonth, formatShortDate } from "@/lib/format";

const WEEKDAYS = ["lu", "ma", "mi", "ju", "vi", "sá", "do"];

/**
 * Check-in and check-out in one calendar: tap the arrival, then the departure, then "Aceptar".
 * The popover stays open until you accept, so you can review or redo the range; closing it
 * any other way discards the draft. Nights taken by other stays can't be picked, but arriving
 * the day someone leaves is fine.
 */
export function DateRangePicker({
  checkIn,
  checkOut,
  others,
  onChange,
  fallbackMonth,
  checkInTime,
  checkOutTime,
  id,
}: {
  checkIn: PlainDate | null;
  checkOut: PlainDate | null;
  /** Other stays of the property (not the one being edited). */
  others: readonly Stay[];
  onChange: (checkIn: PlainDate, checkOut: PlainDate) => void;
  /** Month to show when there are no dates yet. */
  fallbackMonth: YearMonth;
  checkInTime: string;
  checkOutTime: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<RangeSelection>({
    phase: "start",
    checkIn,
    checkOut,
  });
  const [month, setMonth] = useState<YearMonth | null>(checkIn ? yearMonthOf(checkIn) : null);
  const nights = checkIn && checkOut ? daysBetween(checkIn, checkOut) : 0;
  const visible = month ?? fallbackMonth;

  function onOpenChange(next: boolean) {
    if (next) {
      setSelection({ phase: "start", checkIn, checkOut });
      if (checkIn) setMonth(yearMonthOf(checkIn));
    }
    setOpen(next);
  }

  function pick(date: PlainDate) {
    setSelection(selectDate(selection, date, others));
  }

  const draftNights =
    selection.checkIn && selection.checkOut
      ? daysBetween(selection.checkIn, selection.checkOut)
      : 0;

  function accept() {
    if (!selection.checkIn || !selection.checkOut) return;
    onChange(selection.checkIn, selection.checkOut);
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger
        id={id}
        className={cn(inputClass, "flex items-center justify-between gap-2 text-left")}
      >
        <span className="truncate">
          {checkIn && checkOut
            ? `${formatDayMonth(checkIn)} → ${formatDayMonth(checkOut)}`
            : "Elegí las fechas"}
        </span>
        {nights > 0 && (
          <span className="shrink-0 rounded-full bg-track px-2 py-0.5 text-xs font-semibold text-ink-2">
            {nights} {nights === 1 ? "noche" : "noches"}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          sideOffset={6}
          align="start"
          collisionPadding={12}
          className="z-50 outline-none"
        >
          <Popover.Popup className="max-w-[calc(100vw-24px)] rounded-2xl border border-line bg-card p-4 shadow-dock outline-none">
            <Popover.Title className="mb-1 text-sm font-semibold text-ink">
              {selection.phase === "end"
                ? "Elegí la salida"
                : draftNights > 0
                  ? "Revisá las fechas y aceptá"
                  : "Elegí la entrada"}
            </Popover.Title>
            <p className="mb-3 text-xs text-ink-4">
              Entrada {checkInTime} · Salida {checkOutTime} · Se puede entrar el día que otro sale.
            </p>
            <div className="flex items-start gap-6">
              <MonthView
                month={visible}
                selection={selection}
                others={others}
                onPick={pick}
                onPrev={() => {
                  setMonth(shiftYearMonth(visible, -1));
                }}
                onNext={() => {
                  setMonth(shiftYearMonth(visible, 1));
                }}
                showNext="mobile"
              />
              <div className="hidden sm:block">
                <MonthView
                  month={shiftYearMonth(visible, 1)}
                  selection={selection}
                  others={others}
                  onPick={pick}
                  onNext={() => {
                    setMonth(shiftYearMonth(visible, 1));
                  }}
                  showNext="always"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2 border-t border-line pt-3">
              <Popover.Close render={<Button variant="ghost" size="md" />}>Cancelar</Popover.Close>
              <Button variant="ink" size="md" disabled={draftNights === 0} onClick={accept}>
                {draftNights > 0
                  ? `Aceptar · ${String(draftNights)} ${draftNights === 1 ? "noche" : "noches"}`
                  : "Aceptar"}
              </Button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function MonthView({
  month,
  selection,
  others,
  onPick,
  onPrev,
  onNext,
  showNext,
}: {
  month: YearMonth;
  selection: RangeSelection;
  others: readonly Stay[];
  onPick: (date: PlainDate) => void;
  onPrev?: () => void;
  onNext: () => void;
  /** The first month shows "next" only on mobile (desktop has a second month with it). */
  showNext: "mobile" | "always";
}) {
  const { start, days } = monthBounds(month);
  const weeks = monthWeeks(start, days);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const step = steps[event.key];
    const from = (event.target as HTMLElement).dataset.date as PlainDate | undefined;
    if (step === undefined || !from) return;
    event.preventDefault();
    const target = event.currentTarget
      .closest("[data-calendar]")
      ?.querySelector<HTMLButtonElement>(`[data-date="${addDays(from, step)}"]`);
    if (target) target.focus();
    else if (step > 0) onNext();
    else onPrev?.();
  }

  return (
    <div className="w-[252px]" data-calendar>
      <div className="mb-2 flex h-9 items-center justify-between">
        {onPrev ? (
          <NavButton label="Mes anterior" onClick={onPrev}>
            <ChevronLeftIcon size={16} />
          </NavButton>
        ) : (
          <span className="size-9" />
        )}
        <span className="text-sm font-semibold capitalize">{formatYearMonth(month)}</span>
        <span className={showNext === "mobile" ? "sm:invisible" : undefined}>
          <NavButton label="Mes siguiente" onClick={onNext}>
            <ChevronRightIcon size={16} />
          </NavButton>
        </span>
      </div>
      <div role="grid" aria-label={formatYearMonth(month)} onKeyDown={onKeyDown}>
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((d) => (
            <span
              key={d}
              role="columnheader"
              className="pb-1 text-center text-[11px] font-semibold text-ink-4 uppercase"
            >
              {d}
            </span>
          ))}
        </div>
        {weeks.map((week, w) => (
          <div key={w} role="row" className="grid grid-cols-7">
            {week.map((date, i) =>
              date ? (
                <Day key={date} date={date} selection={selection} others={others} onPick={onPick} />
              ) : (
                <span key={`pad-${String(i)}`} role="gridcell" />
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Day({
  date,
  selection,
  others,
  onPick,
}: {
  date: PlainDate;
  selection: RangeSelection;
  others: readonly Stay[];
  onPick: (date: PlainDate) => void;
}) {
  const state = dayState(date, selection, others);
  const edge = state.isCheckIn || state.isCheckOut;
  const label = [
    formatShortDate(date),
    state.isCheckIn && "entrada",
    state.isCheckOut && "salida",
    state.taken && "noche ocupada",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <span
      role="gridcell"
      className={cn("p-px", state.inRange && !state.isCheckIn && "bg-selected")}
    >
      <button
        type="button"
        data-date={date}
        aria-label={label}
        aria-pressed={edge}
        aria-disabled={state.disabled}
        onClick={() => {
          onPick(date);
        }}
        className={cn(
          "flex h-9 w-full items-center justify-center rounded-lg text-sm tabular-nums",
          edge && "bg-ink font-semibold text-page",
          !edge && !state.disabled && "hover:bg-hover",
          state.taken && !edge && "text-ink-4 line-through",
          state.disabled && !state.taken && "text-ink-4",
          state.disabled && "cursor-not-allowed",
        )}
      >
        {Number(date.slice(8))}
      </button>
    </span>
  );
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-hover"
    >
      {children}
    </button>
  );
}

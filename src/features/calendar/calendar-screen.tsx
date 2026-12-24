"use client";

import dynamic from "next/dynamic";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { buildMonthGrid, countTurnovers, type DayCell } from "@/domain/calendar-grid";
import { bookingOnNight, isGuestBooking, nextCheckIn, sortByCheckIn } from "@/domain/booking";
import { monthlyFinance, periodFinance } from "@/domain/finance";
import { eventsByDay } from "@/domain/events";
import { seasonFor } from "@/domain/season";
import { amountDue, receivables } from "@/domain/payments";
import type { Booking } from "@/domain/model";
import { BookingDetail } from "@/features/bookings/booking-detail";
import { DraftRangeProvider, useDraftRange } from "@/features/bookings/draft-range";
import { DayEvents } from "@/features/events/day-events";
import { EventExpenseProvider } from "@/features/events/event-expense";
import { UpcomingEvents } from "@/features/events/upcoming-events";
import { useCan, useGuestName, useProperty } from "@/features/property/property-context";
import {
  addDays,
  isInMonth,
  parsePlainDate,
  parseYearMonth,
  yearMonthOf,
  type PlainDate,
} from "@/lib/dates";
import { formatMonthAbbr, formatShortDate } from "@/lib/format";
import { routes } from "@/lib/routes";

import { CalendarLegend } from "./calendar-legend";
import { MonthGrid } from "./month-grid";
import { Receivables } from "./receivables";
import { SeasonBand, type SeasonSummary } from "./season-band";
import { SummaryCards } from "./summary-cards";
import { UpcomingStays } from "./upcoming-stays";

export type CalendarPanel = { mode: "detail" | "new" | "edit" };

/**
 * The booking form (date picker, guest autocomplete, validation) only shows when creating or
 * editing, so it stays out of the calendar's first load; the calendar warms it right after.
 */
const loadBookingForm = () => import("@/features/bookings/booking-form");
const BookingForm = dynamic(() => loadBookingForm().then((m) => m.BookingForm), {
  loading: () => <div className="h-[560px] animate-pulse rounded-[22px] bg-track" />,
});

/** Which side panel the URL asks for (all three routes share the calendar layout). */
function panelFor(pathname: string): CalendarPanel {
  if (pathname.endsWith("/reservas/nueva")) return { mode: "new" };
  if (/\/reservas\/[^/]+\/editar$/.test(pathname)) return { mode: "edit" };
  return { mode: "detail" };
}

/** Spec §5 "Calendario": summary, month grid, upcoming stays and the side panel. */
export function CalendarScreen() {
  return (
    <DraftRangeProvider>
      <EventExpenseProvider>
        <CalendarContent />
      </EventExpenseProvider>
    </DraftRangeProvider>
  );
}

function CalendarContent() {
  const router = useRouter();
  const panel = panelFor(usePathname());
  const searchParams = useSearchParams();
  const params = useParams<{ id?: string }>();
  const { property, data, today } = useProperty();
  const guestName = useGuestName();
  const canSeeFinance = useCan("finance:view");
  const canCreate = useCan("booking:create");
  const draft = useDraftRange();

  const month = parseYearMonth(searchParams.get("mes")) ?? yearMonthOf(today);
  const { bookings } = data;
  // The form for editing a stay is about the whole stay, not a day.
  const day = panel.mode === "edit" ? null : parsePlainDate(searchParams.get("dia"));

  const upcoming = sortByCheckIn(bookings.filter((b) => b.checkOut > today)).slice(0, 6);
  const selectedId =
    panel.mode === "edit"
      ? (params.id ?? null)
      : (searchParams.get("reserva") ?? upcoming[0]?.id ?? null);
  const selected = bookings.find((b) => b.id === selectedId);

  // Fetch the form's code once the calendar has settled, so "Nueva reserva" opens at once
  // without competing with the first paint.
  useEffect(() => {
    const timer = window.setTimeout(() => void loadBookingForm(), 2500);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  // On narrow screens the panel sits under the calendar: after tapping a day or a stay, bring
  // it into view instead of leaving the change off-screen. Not on first load.
  const panelRef = useRef<HTMLElement>(null);
  const panelKey = `${panel.mode}:${selected?.id ?? ""}:${searchParams.get("entrada") ?? ""}:${day ?? ""}`;
  const firstPanel = useRef(panelKey);
  useEffect(() => {
    const aside = panelRef.current;
    if (!aside || firstPanel.current === panelKey) return;
    firstPanel.current = "";
    if (aside.getBoundingClientRect().top < window.innerHeight) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    aside.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [panelKey]);

  const finance = monthlyFinance(bookings, data.expenses, data.payments, month);
  const seasonWindow = {
    startMonth: property.seasonStartMonth,
    endMonth: property.seasonEndMonth,
  };
  const seasonRange = seasonFor(month, seasonWindow);
  const season: SeasonSummary | null = seasonRange && {
    label: seasonRange.label,
    span: `${formatMonthAbbr(seasonRange.start)}–${formatMonthAbbr(addDays(seasonRange.end, -1))}`,
    finance: periodFinance(bookings, data.expenses, data.payments, seasonRange),
  };
  const owed = receivables(bookings, data.payments, today);
  const arrivals = bookings.filter((b) => isGuestBooking(b) && isInMonth(b.checkIn, month));
  const next = nextCheckIn(bookings, today);

  const select = (booking: Booking) => {
    router.push(routes.calendar(property.slug, { month, booking: booking.id }), { scroll: false });
  };

  /** Marks a day and opens what's on it: the stay, or the form to book it. */
  const openDay = (date: PlainDate, inMonth = yearMonthOf(date)) => {
    const occupant = bookingOnNight(bookings, date) ?? bookings.find((b) => b.checkOut === date);
    if (occupant) {
      router.push(
        routes.calendar(property.slug, { month: inMonth, booking: occupant.id, day: date }),
        { scroll: false },
      );
    } else if (canCreate) {
      router.push(
        routes.newBooking(property.slug, {
          month: inMonth,
          checkIn: date < today ? today : date,
          day: date,
        }),
        { scroll: false },
      );
    }
  };

  return (
    <>
      {season && <SeasonBand season={season} showFinance={canSeeFinance} />}
      <SummaryCards
        month={month}
        finance={finance}
        bookings={bookings}
        arrivals={arrivals}
        turnovers={countTurnovers(month, bookings)}
        showFinance={canSeeFinance}
        nextArrival={
          next
            ? {
                date: formatShortDate(next.checkIn),
                who: `${guestName(next)} · ${String(next.guests)} personas`,
              }
            : null
        }
      />

      <div className="flex flex-wrap items-start gap-[22px]">
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-[22px]">
          <section
            aria-label="Calendario"
            className="rounded-[22px] border border-line bg-card px-[18px] pt-[18px] pb-3.5"
          >
            <CalendarLegend
              checkInTime={property.checkInTime}
              checkOutTime={property.checkOutTime}
            />
            <MonthGrid
              month={month}
              grid={buildMonthGrid(month, bookings)}
              today={today}
              selectedId={panel.mode === "new" ? null : (selected?.id ?? null)}
              draft={panel.mode === "detail" ? null : draft}
              guestName={guestName}
              times={property}
              selectedDay={day}
              events={eventsByDay(data.events)}
              onPickDay={(cell: DayCell<Booking>) => {
                // Days of the next or previous month show here too: stay on this one.
                openDay(cell.date, month);
              }}
            />
          </section>
          <UpcomingEvents onOpenDay={openDay} />
          <Receivables
            items={owed}
            selectedId={selected?.id ?? null}
            guestName={guestName}
            onPick={select}
          />
          <UpcomingStays
            stays={upcoming}
            dueOf={(booking) => amountDue(booking, data.payments)}
            selectedId={selected?.id ?? null}
            guestName={guestName}
            onPick={select}
          />
        </div>

        <aside
          ref={panelRef}
          aria-label="Ficha"
          className="flex max-w-full min-w-0 flex-[1_1_360px] scroll-mt-4 flex-col gap-[22px]"
        >
          {day && <DayEvents day={day} onOpenDay={openDay} />}
          <Panel panel={panel} month={month} selected={selected} />
        </aside>
      </div>
    </>
  );
}

function Panel({
  panel,
  month,
  selected,
}: {
  panel: CalendarPanel;
  month: ReturnType<typeof yearMonthOf>;
  selected: Booking | undefined;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { property, today } = useProperty();

  if (panel.mode === "new") {
    const requested = parsePlainDate(searchParams.get("entrada"));
    return <BookingForm key="new" month={month} defaultCheckIn={requested ?? today} />;
  }
  if (panel.mode === "edit") {
    if (!selected) return <EmptyPanel>No encontramos esa reserva.</EmptyPanel>;
    return (
      <BookingForm key={selected.id} booking={selected} month={month} defaultCheckIn={today} />
    );
  }
  if (!selected) {
    return <EmptyPanel>Tocá una reserva del calendario para ver su ficha.</EmptyPanel>;
  }
  return (
    <BookingDetail
      key={selected.id}
      booking={selected}
      month={month}
      onDeleted={() => {
        router.push(routes.calendar(property.slug, { month }), { scroll: false });
      }}
    />
  );
}

function EmptyPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[22px] border border-dashed border-line-strong p-6 text-sm text-ink-3">
      {children}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, WrenchIcon } from "@/components/icons";
import { can } from "@/domain/permissions";
import { chromeOf, type PropertyChrome } from "@/features/property/chrome";
import { PendingChrome } from "@/features/property/pending-chrome";
import { useProperty } from "@/features/property/property-context";
import { formatYearMonth, shiftYearMonth, yearMonthOf, type YearMonth } from "@/lib/dates";
import { routes } from "@/lib/routes";

import { useSection } from "./use-section";

const roundButton =
  "flex h-11 items-center justify-center rounded-full text-on-inverse no-underline transition-colors hover:bg-inverse-raised";

/** Spec §5: floating dock — month navigation, "Gasto" and "Nueva reserva". */
export function Dock() {
  return <DockView chrome={chromeOf(useProperty())} />;
}

/** The dock needs no property data, so it stays put while another property loads. */
export function DockFallback() {
  return (
    <PendingChrome>{(chrome) => (chrome ? <DockView chrome={chrome} /> : null)}</PendingChrome>
  );
}

function DockView({ chrome }: { chrome: PropertyChrome }) {
  const { property, today } = chrome;
  const { section, month } = useSection();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const canCreateBooking = can(property.role, "booking:create");
  const canCreateExpense = can(property.role, "expense:create");

  const currentMonth = yearMonthOf(today);
  const shownMonth = month ?? currentMonth;
  /** Same screen, another month. */
  const monthHref = (m: YearMonth) => {
    const params = new URLSearchParams(searchParams);
    params.set("mes", m);
    return `${pathname}?${params.toString()}`;
  };

  return (
    <nav
      aria-label="Acciones rápidas"
      className="fixed bottom-[22px] left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 rounded-full bg-inverse p-1.5 shadow-dock"
    >
      {section !== "contactos" && (
        <>
          <div className="flex items-center">
            <Link
              href={monthHref(shiftYearMonth(shownMonth, -1))}
              aria-label="Mes anterior"
              className={`${roundButton} w-11`}
            >
              <ChevronLeftIcon />
            </Link>
            <Link
              href={monthHref(currentMonth)}
              aria-label={`${formatYearMonth(shownMonth)}. Volver al mes actual`}
              className={`${roundButton} px-2 font-display text-base font-bold whitespace-nowrap capitalize sm:min-w-32`}
            >
              {formatYearMonth(shownMonth)}
            </Link>
            <Link
              href={monthHref(shiftYearMonth(shownMonth, 1))}
              aria-label="Mes siguiente"
              className={`${roundButton} w-11`}
            >
              <ChevronRightIcon />
            </Link>
          </div>
          {(canCreateExpense || canCreateBooking) && (
            <span aria-hidden="true" className="mx-1 h-[26px] w-px bg-inverse-line" />
          )}
        </>
      )}
      {canCreateExpense && (
        <Link
          href={routes.expenses(property.slug, { month, isNew: true })}
          aria-label="Registrar gasto o rotura"
          className="flex h-11 items-center gap-2 rounded-full bg-inverse-raised px-3.5 text-sm font-semibold whitespace-nowrap text-on-inverse no-underline sm:px-4"
        >
          <WrenchIcon size={16} className="text-on-inverse-accent" />
          <span className="hidden sm:inline">Gasto</span>
        </Link>
      )}
      {canCreateBooking && (
        <Link
          href={routes.newBooking(property.slug, { month })}
          // Inside the calendar only the side panel changes: don't jump to the top.
          scroll={section !== "calendario" && section !== "reservas"}
          className="flex h-11 items-center gap-2 rounded-full bg-accent-strong px-3.5 text-sm font-semibold whitespace-nowrap text-on-accent no-underline sm:px-[18px]"
        >
          <PlusIcon size={16} />
          <span className="sr-only sm:not-sr-only">Nueva reserva</span>
        </Link>
      )}
    </nav>
  );
}

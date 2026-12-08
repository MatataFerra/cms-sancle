"use client";

import Link from "next/link";

import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, WrenchIcon } from "@/components/icons";
import { formatYearMonth, shiftYearMonth, todayInArgentina, yearMonthOf } from "@/lib/dates";
import { routes } from "@/lib/routes";

import { useShellContext } from "./use-shell-context";

const roundButton =
  "flex h-11 items-center justify-center rounded-full text-on-inverse no-underline transition-colors hover:bg-inverse-raised";

/** Spec §5: floating dock — month navigation, "Gasto" and "Nueva reserva". */
export function Dock() {
  const { property, section, month } = useShellContext();
  const currentMonth = yearMonthOf(todayInArgentina());
  const shownMonth = month ?? currentMonth;
  const monthHref = (m: typeof shownMonth) =>
    section === "gastos" ? routes.expenses(property.slug, m) : routes.calendar(property.slug, m);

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
          <span aria-hidden="true" className="mx-1 h-[26px] w-px bg-inverse-line" />
        </>
      )}
      <Link
        href={routes.newExpense(property.slug, month)}
        aria-label="Registrar gasto o rotura"
        className="flex h-11 items-center gap-2 rounded-full bg-inverse-raised px-3.5 text-sm font-semibold whitespace-nowrap text-on-inverse no-underline sm:px-4"
      >
        <WrenchIcon size={16} className="text-on-inverse-accent" />
        <span className="hidden sm:inline">Gasto</span>
      </Link>
      <Link
        href={routes.newBooking(property.slug)}
        className="flex h-11 items-center gap-2 rounded-full bg-accent px-3.5 text-sm font-semibold whitespace-nowrap text-on-accent no-underline sm:px-[18px]"
      >
        <PlusIcon size={16} />
        <span className="sr-only sm:not-sr-only">Nueva reserva</span>
      </Link>
    </nav>
  );
}

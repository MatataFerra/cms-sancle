import { format } from "date-fns";
import { es } from "date-fns/locale";

import type { Currency } from "@/domain/property-settings";

import { todayInArgentina, toEpochDay, type PlainDate, type YearMonth } from "./dates";

const moneyFormatters: Record<Currency, Intl.NumberFormat> = {
  ARS: new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }),
  USD: new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }),
};

const integerFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Integer amounts in the property's currency: 90000 → "$ 90.000" (ARS), "US$ 90.000" (USD). */
export function formatMoney(amount: number, currency: Currency = "ARS"): string {
  return moneyFormatters[currency].format(amount);
}

/** Signed amount with a typographic minus: −90000 → "− $ 90.000". */
export function formatSignedMoney(amount: number, currency: Currency = "ARS"): string {
  return amount < 0 ? `− ${formatMoney(-amount, currency)}` : formatMoney(amount, currency);
}

/** "$" or "US$": the prefix of money inputs. */
export function currencySymbol(currency: Currency): string {
  return currency === "USD" ? "US$" : "$";
}

export function formatInteger(value: number): string {
  return integerFormatter.format(value);
}

/** 0.9032 → "90 %". */
export function formatPercent(ratio: number): string {
  return `${String(Math.round(ratio * 100))} %`;
}

function toDate(date: PlainDate): Date {
  // Noon UTC keeps the calendar day stable in any local zone.
  return new Date(toEpochDay(date) * 86_400_000 + 43_200_000);
}

/** "dom 3 ene" */
export function formatShortDate(date: PlainDate): string {
  return format(toDate(date), "EEE d MMM", { locale: es });
}

/** "martes 8 de diciembre" */
export function formatLongDate(date: PlainDate): string {
  return format(toDate(date), "EEEE d 'de' MMMM", { locale: es });
}

/** "3 ene 2027" */
export function formatDateWithYear(date: PlainDate): string {
  return format(toDate(date), "d MMM yyyy", { locale: es });
}

/** "3 ene" */
export function formatDayMonth(date: PlainDate): string {
  return format(toDate(date), "d MMM", { locale: es });
}

/** When a record was created (ISO timestamp), as its day in Argentina: "3 dic", or "3 dic 2025" in another year. */
export function formatCreatedOn(createdAt: string, today: PlainDate): string {
  const day = todayInArgentina(new Date(createdAt));
  return day.slice(0, 4) === today.slice(0, 4) ? formatDayMonth(day) : formatDateWithYear(day);
}

/** "ene" */
export function formatMonthAbbr(date: PlainDate): string {
  return format(toDate(date), "MMM", { locale: es });
}

/** "enero" */
export function formatMonthName(month: YearMonth): string {
  return format(toDate(`${month}-01` as PlainDate), "LLLL", { locale: es });
}

/** 1363149 → "1,3 MB" */
export function formatFileSize(bytes: number): string {
  if (bytes < 1_048_576) return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${decimalFormatter.format(bytes / 1_048_576)} MB`;
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${formatInteger(count)} ${count === 1 ? singular : pluralForm}`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

import type { YearMonth } from "./dates";

/** Spanish URL segments (no ñ), English identifiers. */
export const routes = {
  properties: () => "/propiedades",
  calendar: (slug: string, month?: YearMonth | null) =>
    withMonth(`/propiedades/${slug}/calendario`, month),
  expenses: (slug: string, month?: YearMonth | null) =>
    withMonth(`/propiedades/${slug}/gastos`, month),
  contacts: (slug: string) => `/propiedades/${slug}/contactos`,
  newBooking: (slug: string) => `/propiedades/${slug}/reservas/nueva`,
  newExpense: (slug: string, month?: YearMonth | null) =>
    `${withMonth(`/propiedades/${slug}/gastos`, month)}${month ? "&" : "?"}nuevo=1`,
} as const;

function withMonth(path: string, month?: YearMonth | null) {
  return month ? `${path}?mes=${month}` : path;
}

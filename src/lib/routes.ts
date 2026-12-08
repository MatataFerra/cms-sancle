import type { PlainDate, YearMonth } from "./dates";

/** Spanish URL segments (no ñ), English identifiers. */

type CalendarParams = { month?: YearMonth | null; booking?: string | null };

function withQuery(path: string, query: Record<string, string | null | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

const base = (slug: string) => `/propiedades/${slug}`;

export const routes = {
  properties: () => "/propiedades",
  calendar: (slug: string, { month, booking }: CalendarParams = {}) =>
    withQuery(`${base(slug)}/calendario`, { mes: month, reserva: booking }),
  newBooking: (
    slug: string,
    { month, checkIn }: { month?: YearMonth | null; checkIn?: PlainDate } = {},
  ) => withQuery(`${base(slug)}/reservas/nueva`, { mes: month, entrada: checkIn }),
  editBooking: (slug: string, bookingId: string, month?: YearMonth | null) =>
    withQuery(`${base(slug)}/reservas/${bookingId}/editar`, { mes: month }),
  expenses: (slug: string, { month, isNew }: { month?: YearMonth | null; isNew?: boolean } = {}) =>
    withQuery(`${base(slug)}/gastos`, { mes: month, nuevo: isNew ? "1" : null }),
  contacts: (slug: string, contactId?: string | null) =>
    withQuery(`${base(slug)}/contactos`, { id: contactId }),
} as const;

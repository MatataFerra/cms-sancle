import type { PlainDate, YearMonth } from "./dates";

/** Spanish URL segments (no ñ), English identifiers. */

type CalendarParams = {
  month?: YearMonth | null;
  booking?: string | null;
  /** The day tapped, marked in the grid. */
  day?: PlainDate;
};

function withQuery(path: string, query: Record<string, string | null | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

const base = (slug: string) => `/propiedades/${slug}`;

/**
 * Where to go after signing in. Only same-site paths are allowed ("/x", not "//evil.com",
 * "/\\evil.com" or "https://…"), so `?volver=` can't become an open redirect.
 */
export function safeNextPath(value: string | null | undefined): string {
  const fallback = "/propiedades";
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const url = new URL(value, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    const path = url.pathname + url.search;
    // Check what's returned, not just the input: resolving dot segments turns "/.//evil.com"
    // into "//evil.com", which a browser reads as another host.
    if (path.startsWith("//") || path.includes("\\")) return fallback;
    return path;
  } catch {
    return fallback;
  }
}

export const routes = {
  /** The public landing; signed-in visitors are sent on to their properties by the proxy. */
  home: () => "/",
  signIn: (next?: string | null) => withQuery("/ingresar", { volver: next }),
  signUp: ({ invitation, email }: { invitation?: string; email?: string } = {}) =>
    withQuery("/registrarse", { invitacion: invitation, email }),
  forgotPassword: () => "/recuperar",
  terms: () => "/terminos",
  privacy: () => "/privacidad",
  guides: () => "/guias",
  guide: (slug: string) => `/guias/${slug}`,
  invitation: (id: string) => `/invitacion/${id}`,
  team: () => "/equipo",
  account: () => "/cuenta",
  reactivateAccount: () => "/cuenta/reactivar",
  /** Where the email confirmation link lands: a button confirms and signs in, then `next`. */
  confirmEmail: (token: string, next?: string | null) =>
    withQuery("/confirmar-email", { token, volver: next }),
  /** After confirming the email: the new account picks its password. */
  choosePassword: (next?: string | null) =>
    withQuery("/cuenta/elegir-contrasena", { volver: next }),
  confirmPasswordChange: (code: string) => withQuery("/cuenta/contrasena", { codigo: code }),
  properties: () => "/propiedades",
  newProperty: () => "/propiedades/nueva",
  members: (slug: string) => `${base(slug)}/miembros`,
  propertySettings: (slug: string) => `${base(slug)}/ajustes`,
  /** Immutable per photo id: a new upload gets a new URL. */
  propertyPhoto: (propertyId: string, photoId: string) =>
    `/api/propiedades/${propertyId}/foto/${photoId}`,
  calendar: (slug: string, { month, booking, day }: CalendarParams = {}) =>
    withQuery(`${base(slug)}/calendario`, { mes: month, reserva: booking, dia: day }),
  newBooking: (
    slug: string,
    {
      month,
      checkIn,
      day,
    }: { month?: YearMonth | null; checkIn?: PlainDate; day?: PlainDate } = {},
  ) => withQuery(`${base(slug)}/reservas/nueva`, { mes: month, entrada: checkIn, dia: day }),
  editBooking: (slug: string, bookingId: string, month?: YearMonth | null) =>
    withQuery(`${base(slug)}/reservas/${bookingId}/editar`, { mes: month }),
  expenses: (slug: string, { month, isNew }: { month?: YearMonth | null; isNew?: boolean } = {}) =>
    withQuery(`${base(slug)}/gastos`, { mes: month, nuevo: isNew ? "1" : null }),
  /** Excel report of a period, both days included. */
  exportReport: (
    slug: string,
    {
      first,
      last,
      byGuest,
    }: { first: PlainDate; last: PlainDate; byGuest?: { detailed: boolean } },
  ) =>
    withQuery(`/api/exportar/${slug}`, {
      desde: first,
      hasta: last,
      reporte: byGuest ? "huespedes" : null,
      detalle: byGuest?.detailed ? "1" : null,
    }),
  /** Opens a booking document: checks access and redirects to a short-lived signed URL. */
  document: (documentId: string) => `/api/documentos/${documentId}`,
  contacts: (slug: string, contactId?: string | null) =>
    withQuery(`${base(slug)}/contactos`, { id: contactId }),
} as const;

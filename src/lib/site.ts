import { env } from "@/env";

/** What the app is, in the words used for search results, link previews and the manifest. */
export const SITE = {
  name: "Sancle",
  title: "Sancle · Software para administrar alquileres temporarios",
  description:
    "Calendario de reservas, cobros, gastos y roturas, contactos y documentación de cada propiedad, para vos y quien te ayuda a administrarla.",
} as const;

/** The canonical origin (the custom domain in production), for absolute URLs. */
export const siteUrl = new URL(env.BETTER_AUTH_URL);

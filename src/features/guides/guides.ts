import type { PlainDate } from "@/lib/dates";

/**
 * A public guide: an article that answers something owners search for, written so it's
 * useful on its own and ends pointing at Sancle. The body lives in
 * `src/content/guias/<slug>.mdx`; this is what lists, metadata and the sitemap read.
 */
export type Guide = {
  /** URL segment: Spanish, no ñ or accents, words joined by hyphens. */
  slug: string;
  /** The page title and H1. Lead with what people type into Google. */
  title: string;
  /** The search-result snippet: 120–160 characters. */
  description: string;
  /** Short label above the title in the list. */
  topic: string;
  published: PlainDate;
  /** Set when the text changes in substance; the sitemap and JSON-LD use it. */
  updated?: PlainDate;
  readingMinutes: number;
};

/** Newest first. Adding a guide: an entry here plus its `.mdx` in `content.ts`. */
export const GUIDES: readonly Guide[] = [
  {
    slug: "que-ver-en-san-clemente-del-tuyu",
    title: "Qué ver en San Clemente del Tuyú: las atracciones principales",
    description:
      "Mundo Marino, Termas Marinas, Faro San Antonio, Punta Rasa y más: qué ver en San Clemente del Tuyú, con consejos para armar los días de tu estadía.",
    topic: "San Clemente",
    published: "2026-12-10" as PlainDate,
    readingMinutes: 4,
  },
  {
    slug: "wifi-prepago-o-abono-casa-en-la-costa",
    title: "¿Wifi prepago o abono todo el año? La cuenta para tu casa en la costa",
    description:
      "¿Internet prepago o abono mensual para tu casa en la costa? Hicimos la cuenta con los precios de Atcco en San Clemente del Tuyú para ver cuál conviene.",
    topic: "Servicios",
    published: "2026-12-10" as PlainDate,
    readingMinutes: 4,
  },
  {
    slug: "como-fidelizar-huespedes-alquiler-temporario",
    title: "Cómo lograr que tus huéspedes vuelvan cada temporada",
    description:
      "La bienvenida, acordarte de cada familia y un beneficio para el que vuelve: cómo lograr que tus huéspedes de alquiler temporario repitan cada verano.",
    topic: "Huéspedes",
    published: "2026-12-10" as PlainDate,
    readingMinutes: 4,
  },
  {
    slug: "arreglos-casa-entre-estadias",
    title: "Arreglar la casa entre estadías: cómo aprovechar los huecos del calendario",
    description:
      "Usá los días vacíos entre reservas para arreglar la electricidad, limpiar el tanque o pintar, sin que ningún huésped lo sufra. Así lo hicimos nosotros.",
    topic: "Mantenimiento",
    published: "2026-12-10" as PlainDate,
    readingMinutes: 4,
  },
  {
    slug: "como-organizar-reservas-alquiler-temporario",
    title: "Cómo organizar las reservas de un alquiler temporario",
    description:
      "Calendario, señas, recambios y datos del huésped: un método simple para que nunca se pisen dos reservas en tu casa de alquiler temporario.",
    topic: "Reservas",
    published: "2026-12-10" as PlainDate,
    readingMinutes: 5,
  },
];

export function findGuide(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

/** The date a guide last changed: what search engines get as "modified". */
export function lastModified(guide: Guide): PlainDate {
  return guide.updated ?? guide.published;
}

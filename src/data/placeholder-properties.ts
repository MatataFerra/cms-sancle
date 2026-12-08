/**
 * Stage 1 placeholder so the shell renders with realistic content.
 * Replaced by the local repository + seed in stage 3.
 */
export type PlaceholderProperty = {
  slug: string;
  name: string;
  subtitle: string;
  counts: { upcoming: number; pendingExpenses: number; contacts: number };
};

export const PLACEHOLDER_PROPERTIES: PlaceholderProperty[] = [
  {
    slug: "duplex-san-clemente",
    name: "Dúplex San Clemente",
    subtitle: "Reservas, gastos, contactos y documentación · temporada 2026–27",
    counts: { upcoming: 7, pendingExpenses: 2, contacts: 6 },
  },
  {
    slug: "casa-mar-de-ajo",
    name: "Casa Mar de Ajó",
    subtitle: "Reservas, gastos, contactos y documentación",
    counts: { upcoming: 0, pendingExpenses: 0, contacts: 0 },
  },
];

export function findPlaceholderProperty(slug: string): PlaceholderProperty | undefined {
  return PLACEHOLDER_PROPERTIES.find((property) => property.slug === slug);
}

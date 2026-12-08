"use client";

import { notFound, useParams, usePathname, useSearchParams } from "next/navigation";

import { findPlaceholderProperty } from "@/data/placeholder-properties";
import { parseYearMonth } from "@/lib/dates";

export type Section = "calendario" | "gastos" | "contactos" | "otro";

function sectionOf(pathname: string): Section {
  const segment = pathname.split("/")[3];
  return segment === "calendario" || segment === "gastos" || segment === "contactos"
    ? segment
    : "otro";
}

/** Property, section and `?mes=` for the current property route. */
export function useShellContext() {
  const params = useParams<{ slug: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const property = findPlaceholderProperty(params.slug);
  if (!property) notFound();

  return {
    property,
    section: sectionOf(pathname),
    month: parseYearMonth(searchParams.get("mes")),
  };
}

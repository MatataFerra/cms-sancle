"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { parseYearMonth, type YearMonth } from "@/lib/dates";

export type Section = "calendario" | "gastos" | "contactos" | "reservas" | "miembros" | "ajustes";

/** Current section (from /propiedades/[slug]/<section>) and the `?mes=` value. */
export function useSection(): { section: Section; month: YearMonth | null } {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const segment = pathname.split("/")[3];
  const section: Section =
    segment === "gastos" ||
    segment === "contactos" ||
    segment === "reservas" ||
    segment === "miembros" ||
    segment === "ajustes"
      ? segment
      : "calendario";
  return { section, month: parseYearMonth(searchParams.get("mes")) };
}

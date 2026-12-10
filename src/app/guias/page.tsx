import type { Metadata } from "next";

import { GuideIndex } from "@/features/guides/guide-index";

export const metadata: Metadata = {
  title: "Guías para administrar alquileres temporarios",
  description:
    "Reservas, señas, huéspedes, gastos y el neto de cada mes: guías prácticas para propietarios de casas y departamentos de alquiler temporario.",
  robots: { index: true, follow: true },
  alternates: { canonical: "/guias" },
};

export default function Page() {
  return <GuideIndex />;
}

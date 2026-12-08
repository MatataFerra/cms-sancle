import type { Metadata } from "next";

import { PlaceholderPanel } from "@/components/ui/placeholder-panel";

export const metadata: Metadata = { title: "Calendario" };

export default function CalendarPage() {
  return (
    <PlaceholderPanel title="Calendario">
      Acá va la grilla del mes, el resumen y la ficha de la reserva (etapa 3).
    </PlaceholderPanel>
  );
}

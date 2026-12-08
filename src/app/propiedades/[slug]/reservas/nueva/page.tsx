import type { Metadata } from "next";

import { PlaceholderPanel } from "@/components/ui/placeholder-panel";

export const metadata: Metadata = { title: "Nueva reserva" };

export default function NewBookingPage() {
  return (
    <PlaceholderPanel title="Nueva reserva">
      Acá va el formulario de reserva con precio, seña, color y validación de superposición (etapa
      3).
    </PlaceholderPanel>
  );
}

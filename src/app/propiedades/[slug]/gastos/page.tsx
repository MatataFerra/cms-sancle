import type { Metadata } from "next";

import { PlaceholderPanel } from "@/components/ui/placeholder-panel";

export const metadata: Metadata = { title: "Gastos y roturas" };

export default function ExpensesPage() {
  return (
    <PlaceholderPanel title="Gastos y roturas">
      Acá va el resultado del mes, la lista de gastos y el formulario para registrar uno (etapa 3).
    </PlaceholderPanel>
  );
}

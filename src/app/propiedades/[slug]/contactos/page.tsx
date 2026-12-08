import type { Metadata } from "next";

import { PlaceholderPanel } from "@/components/ui/placeholder-panel";

export const metadata: Metadata = { title: "Contactos" };

export default function ContactsPage() {
  return (
    <PlaceholderPanel title="Contactos">
      Acá va el buscador, la lista de huéspedes y la ficha con su historial (etapa 3).
    </PlaceholderPanel>
  );
}

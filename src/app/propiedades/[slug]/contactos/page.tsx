import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

import { ContactsScreen } from "@/features/contacts/contacts-screen";

export const metadata: Metadata = { title: "Contactos" };

export default function ContactsPage() {
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <ContactsScreen />
    </PropertyReady>
  );
}

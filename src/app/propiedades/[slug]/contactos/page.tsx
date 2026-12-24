import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ContactsFallback } from "@/features/property/screen-fallbacks";

import { ContactsScreen } from "@/features/contacts/contacts-screen";

export const metadata: Metadata = { title: "Contactos" };

export default function ContactsPage() {
  return (
    <PropertyReady fallback={<ContactsFallback />}>
      <ContactsScreen />
    </PropertyReady>
  );
}

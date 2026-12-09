import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";
import { PropertySettingsScreen } from "@/features/property/property-settings-screen";

export const metadata: Metadata = { title: "Ajustes de la propiedad" };

export default function PropertySettingsPage() {
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <PropertySettingsScreen />
    </PropertyReady>
  );
}

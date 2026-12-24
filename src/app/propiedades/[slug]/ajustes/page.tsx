import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { SettingsFallback } from "@/features/property/screen-fallbacks";
import { PropertySettingsScreen } from "@/features/property/property-settings-screen";

export const metadata: Metadata = { title: "Ajustes de la propiedad" };

export default function PropertySettingsPage() {
  return (
    <PropertyReady fallback={<SettingsFallback />}>
      <PropertySettingsScreen />
    </PropertyReady>
  );
}

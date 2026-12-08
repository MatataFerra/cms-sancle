import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

import { CalendarScreen } from "@/features/calendar/calendar-screen";

export const metadata: Metadata = { title: "Calendario" };

export default function CalendarPage() {
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <CalendarScreen panel={{ mode: "detail" }} />
    </PropertyReady>
  );
}

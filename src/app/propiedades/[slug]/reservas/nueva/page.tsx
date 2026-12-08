import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

import { CalendarScreen } from "@/features/calendar/calendar-screen";

export const metadata: Metadata = { title: "Nueva reserva" };

export default function NewBookingPage() {
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <CalendarScreen panel={{ mode: "new" }} />
    </PropertyReady>
  );
}

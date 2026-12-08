import type { Metadata } from "next";

import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

export const metadata: Metadata = { title: "Editar reserva" };

export default function EditBookingPage() {
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <CalendarScreen panel={{ mode: "edit" }} />
    </PropertyReady>
  );
}

import type { ReactNode } from "react";

import { CalendarScreen } from "@/features/calendar/calendar-screen";
import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

/**
 * Calendar, new booking and edit booking share this layout so the calendar stays mounted
 * while you move between them: only the side panel changes (it reads the URL), and the page
 * neither re-renders from scratch nor jumps. The pages themselves only set the title.
 */
export default function CalendarLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PropertyReady fallback={<ScreenFallback />}>
        <CalendarScreen />
      </PropertyReady>
      {children}
    </>
  );
}

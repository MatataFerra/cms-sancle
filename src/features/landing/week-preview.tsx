import { CheckIcon } from "@/components/icons";
import { bookingBarClass, bookingTextColor } from "@/features/bookings/booking-style";
import { cn } from "@/lib/cn";

import { Tilt, TiltGlare } from "./tilt";
import { TurnoverKnot } from "./turnover-knot";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAYS = [11, 12, 13, 14, 15, 16, 17];
const TURNOVER_DAY = 14;

const ownerUse = { status: "owner_use", color: "sea" } as const;
const martin = { status: "deposit_pending", color: "lifeguard" } as const;

/** Bars draw left to right, then the knot and the chips land. */
const grow = "origin-left motion-safe:animate-grow";
const land = "motion-safe:animate-fade-in motion-safe:[animation-delay:900ms]";

/** Hero card: one January week with a same-day turnover (example data, not read from the DB). */
export function WeekPreview() {
  return (
    <figure
      aria-label="Ejemplo de una semana en el calendario con un recambio"
      className="m-0 max-w-[600px] flex-[1_1_460px]"
    >
      {/* Tilts toward the cursor; the chips float in front of the card (translate-z). */}
      <Tilt className="relative pt-[26px] pb-[30px]">
        <div className="relative rounded-[22px] border border-line bg-card px-[18px] pt-[18px] pb-[22px] shadow-float">
          <TiltGlare />
          {/* On phones the title drops below the floating "Neto" chip instead of under it. */}
          <div className="px-1 pb-3 max-sm:pt-[52px]">
            <span className="font-display text-[17px] font-bold">Dúplex San Clemente · enero</span>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold tracking-[0.08em] text-ink-4 uppercase">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 pt-2 pb-3 text-center font-display text-[22px] font-bold">
            {DAYS.map((day) => (
              <span key={day} className={day === TURNOVER_DAY ? "text-accent-strong" : undefined}>
                {day}
              </span>
            ))}
          </div>
          {/* Owner use until Thursday 10:00, Martín from 15:00: halves of the 4th day. */}
          <div className="relative h-[34px]">
            <div
              style={{ color: bookingTextColor(ownerUse) }}
              className={cn(
                bookingBarClass(ownerUse),
                grow,
                "absolute inset-y-0 left-0 w-[calc(50%-5px)] rounded-r-[17px] pl-3 text-[13px] leading-[34px] font-semibold motion-safe:[animation-delay:500ms]",
              )}
            >
              Uso propio
            </div>
            <div
              style={{ color: bookingTextColor(martin) }}
              className={cn(
                bookingBarClass(martin),
                grow,
                "absolute inset-y-0 right-0 left-[calc(50%+5px)] rounded-l-[17px] pl-[18px] text-[13px] leading-[34px] font-semibold motion-safe:[animation-delay:750ms]",
              )}
            >
              Martín Rossi
            </div>
            <TurnoverKnot
              size={28}
              className={cn("absolute top-[3px] left-[calc(50%-14px)]", land)}
            />
          </div>
          <div className="mt-3 flex justify-between gap-2.5 text-[13px] text-ink-2">
            <span>Jueves 14: sale a las 10:00, entra a las 15:00</span>
            <span className="shrink-0 font-semibold text-warning-fg">Falta seña</span>
          </div>
        </div>

        <div
          className={cn(
            "absolute -top-1.5 right-[18px] translate-z-[60px] rounded-2xl bg-inverse px-4 py-3 text-on-inverse shadow-chip",
            land,
          )}
        >
          <div className="text-[11px] tracking-[0.1em] text-on-inverse-muted uppercase">
            Neto de enero
          </div>
          <div className="mt-0.5 font-display text-2xl font-extrabold">$ 2.136.000</div>
        </div>

        <div
          className={cn(
            "absolute bottom-0 -left-3.5 flex translate-z-[40px] items-center gap-2 rounded-full border border-line bg-card py-2 pr-3.5 pl-2 text-[13px] font-semibold shadow-float",
            land,
          )}
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-positive text-card">
            <CheckIcon size={12} strokeWidth={3.2} />
          </span>
          DNI · Contrato · Seña
        </div>
      </Tilt>
    </figure>
  );
}

import type { ReactNode } from "react";

import { BOOKING_COLORS, textColorOn, type BookingColor } from "@/domain/colors";
import { BOOKING_BG } from "@/features/bookings/booking-style";
import { cn } from "@/lib/cn";

import { TurnoverKnot } from "./turnover-knot";

/**
 * What the panel beside each step shows: small, static stand-ins for the real screens, with
 * the sample data from the spec. Decorative (the step text already says it), so the frame
 * that holds them is aria-hidden.
 */
export const STORY_PANELS: readonly ReactNode[] = [
  <CalendarPanel key="calendar" />,
  <DocumentsPanel key="documents" />,
  <NetPanel key="net" />,
  <TeamPanel key="team" />,
];

const layer = "flex h-full flex-col justify-center p-4 lg:p-6";
const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function Bar({
  color,
  className,
  children,
}: {
  color: BookingColor;
  className: string;
  children?: ReactNode;
}) {
  return (
    <div
      style={{ color: textColorOn(BOOKING_COLORS[color].hex) }}
      className={cn(
        BOOKING_BG[color],
        "absolute inset-y-0 pl-3 text-[13px] leading-[30px] font-semibold",
        className,
      )}
    >
      {children}
    </div>
  );
}

function CalendarPanel() {
  return (
    <div className={cn(layer, "gap-3.5")}>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold tracking-[0.08em] text-ink-4 uppercase">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 text-center font-display text-xl font-bold">
        {[24, 25, 26, 27, 28, 29, 30].map((day) => (
          <span key={day} className={day === 30 ? "text-accent-strong" : undefined}>
            {day}
          </span>
        ))}
      </div>
      <div className="relative h-[30px]">
        <Bar
          color="plum"
          className="right-[calc(7.14%+5px)] left-[calc(7.14%+5px)] truncate rounded-[15px]"
        >
          Carla Benítez · 7 noches
        </Bar>
      </div>
      <div className="relative h-[30px]">
        <Bar color="ocean" className="left-0 w-[calc(92.86%-5px)] rounded-r-[15px]" />
        <Bar color="sand" className="right-0 left-[calc(92.86%+5px)] rounded-l-[15px]" />
        <TurnoverKnot size={24} className="absolute top-[3px] left-[calc(92.86%-12px)]" />
      </div>
      <p className="m-0 rounded-[10px] bg-notice-bg px-3 py-2.5 text-[13px] text-ink-2">
        Domingo 30: sale Pablo a las 10:00 y entra Sofía a las 15:00. Quedan 5 horas para la
        limpieza.
      </p>
    </div>
  );
}

function DocumentsPanel() {
  const rows = [
    { label: "DNI del titular", ok: true },
    { label: "Contrato firmado", ok: false },
    { label: "Comprobante de seña", ok: true },
  ];
  return (
    <div className={cn(layer, "gap-2.5")}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-[22px] font-extrabold">Lucía Fernández</span>
        <span className="text-[13px] font-semibold text-warning-strong">2 de 3 listos</span>
      </div>
      {rows.map((row) => (
        <div
          key={row.label}
          className={cn(
            "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm sm:py-2.5",
            row.ok ? "bg-selected" : "bg-warning-bg",
          )}
        >
          <span className={cn("size-[22px] rounded-full", row.ok ? "bg-positive" : "bg-accent")} />
          <span className="flex-1 font-medium">{row.label}</span>
          <span className={cn("text-xs", row.ok ? "text-positive" : "text-warning-strong")}>
            {row.ok ? "Cargado" : "Falta"}
          </span>
        </div>
      ))}
      <div className="rounded-[14px] border-2 border-dashed border-dropzone p-3 text-center text-[13px] font-semibold text-ink-2 sm:p-4">
        Arrastrá el contrato acá
      </div>
    </div>
  );
}

function NetPanel() {
  // Share of January's income: net, then damage, maintenance, cleaning, utilities.
  const segments = [
    { pct: 90.3, className: "bg-positive" },
    { pct: 1.6, className: "bg-cat-damage" },
    { pct: 2.6, className: "bg-cat-maintenance" },
    { pct: 3.2, className: "bg-net-bar" },
    { pct: 2.3, className: "bg-cat-utilities" },
  ];
  return (
    <div className={cn(layer, "gap-3.5")}>
      <div className="text-xs tracking-[0.08em] text-ink-4 uppercase">Neto de enero</div>
      <div className="font-display text-[44px] leading-none font-extrabold tracking-[-0.02em]">
        $ 2.136.000
      </div>
      <div className="flex h-3.5 overflow-hidden rounded-[7px] bg-track">
        {segments.map((s) => (
          <span key={s.className} style={{ width: `${String(s.pct)}%` }} className={s.className} />
        ))}
      </div>
      <div className="flex flex-col gap-1.5 text-sm text-ink-2">
        <div className="flex justify-between gap-3">
          <span>Ingresos (31 noches prorrateadas)</span>
          <strong className="text-ink">$ 2.365.000</strong>
        </div>
        <div className="flex justify-between gap-3">
          <span>Roturas, limpieza, servicios</span>
          <strong className="text-warning-strong">− $ 229.000</strong>
        </div>
        <div className="flex justify-between gap-3">
          <span>Vaso de licuadora, cobrado al huésped</span>
          <span className="shrink-0">no resta</span>
        </div>
      </div>
    </div>
  );
}

function Avatar({ color, children }: { color: BookingColor | "you"; children: string }) {
  return (
    <span
      style={color === "you" ? undefined : { color: textColorOn(BOOKING_COLORS[color].hex) }}
      className={cn(
        "flex size-[38px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
        color === "you" ? "bg-inverse text-on-inverse" : BOOKING_BG[color],
      )}
    >
      {children}
    </span>
  );
}

function TeamPanel() {
  return (
    <div className={cn(layer, "gap-2 sm:gap-3")}>
      <div className="flex flex-wrap gap-2 pb-1">
        <span className="rounded-full bg-inverse px-3.5 py-2 text-[13px] font-semibold text-on-inverse">
          Dúplex San Clemente
        </span>
        <span className="rounded-full border border-line-strong px-3.5 py-2 text-[13px] font-semibold">
          Casa Mar de Ajó
        </span>
        <span className="rounded-full border border-dashed border-line-strong px-3.5 py-2 text-[13px] text-ink-3">
          + Nueva propiedad
        </span>
      </div>
      <div className="flex items-center gap-3 border-t border-line-soft py-1.5 sm:py-2.5">
        <Avatar color="you">VOS</Avatar>
        <span className="flex-1 font-semibold">Vos</span>
        <span className="rounded-full bg-positive-bg px-2.5 py-1 text-xs font-semibold text-positive-fg">
          Propietario
        </span>
      </div>
      <div className="flex items-center gap-3 border-t border-line-soft py-1.5 sm:py-2.5">
        <Avatar color="ocean">LF</Avatar>
        <span className="flex-1 font-semibold">Lucas Ferreyra</span>
        <span className="rounded-full bg-neutral-chip px-2.5 py-1 text-xs font-semibold text-neutral-chip-fg">
          Administra
        </span>
      </div>
      <div className="flex items-center gap-3 border-t border-line-soft py-1.5 sm:py-2.5">
        <Avatar color="plum">PG</Avatar>
        <span className="flex-1">
          <span className="block font-semibold">Pablo Gómez</span>
          <span className="block text-xs text-ink-3">Huésped · 2 estadías · se agendó solo</span>
        </span>
      </div>
    </div>
  );
}

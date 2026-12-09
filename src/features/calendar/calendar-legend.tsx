import { SwapIcon } from "@/components/icons";

export function CalendarLegend({
  checkInTime,
  checkOutTime,
}: {
  checkInTime: string;
  checkOutTime: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-1 pb-3.5">
      <div className="flex flex-wrap gap-4 text-[13px] text-ink-2">
        <LegendItem swatch="bg-booking-sea">Confirmada (color de la reserva)</LegendItem>
        <LegendItem swatch="bg-booking-sea stripes-pending-dark">Rayado: falta seña</LegendItem>
        <LegendItem swatch="stripes-owner">Uso propio (color exclusivo)</LegendItem>
        <span className="flex items-center gap-1.5">
          <span className="flex size-[18px] items-center justify-center rounded-full bg-white shadow-[0_0_0_1.5px_var(--color-accent)]">
            <SwapIcon size={10} strokeWidth={3} className="text-cat-damage" />
          </span>
          Recambio: sale uno y entra otro
        </span>
      </div>
      <div className="text-xs text-ink-4">
        Entrada {checkInTime} · Salida {checkOutTime}
      </div>
    </div>
  );
}

function LegendItem({ swatch, children }: { swatch: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-4 rounded-[5px] ${swatch}`} />
      {children}
    </span>
  );
}

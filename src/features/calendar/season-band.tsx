import type { PeriodFinance } from "@/domain/finance";
import { useMoney } from "@/features/property/property-context";
import { cn } from "@/lib/cn";

export type SeasonSummary = {
  /** "Temporada 26/27" */
  label: string;
  /** "nov–mar" */
  span: string;
  finance: PeriodFinance;
};

/**
 * The season the viewed month belongs to, above the month cards: net first (owners only),
 * then occupancy. Hidden outside the season.
 */
export function SeasonBand({
  season,
  showFinance,
}: {
  season: SeasonSummary;
  showFinance: boolean;
}) {
  const money = useMoney();
  const { finance } = season;
  const occupancy = Math.round(finance.occupancy * 100);

  return (
    <section
      aria-label={`Resumen de la ${season.label.toLowerCase()}`}
      className="flex flex-col gap-4 rounded-card-sm border border-net-line bg-net-bg px-5 py-[18px] sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:px-6 sm:py-5"
    >
      <div className="min-w-0">
        <div className="section-label text-positive-fg">
          {season.label} · {season.span}
        </div>
        {showFinance ? (
          <>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5">
              <span className="font-display text-[40px] leading-none font-extrabold text-ink sm:text-[48px]">
                {money.signed(finance.net)}
              </span>
              <span className="text-sm font-semibold text-net-fg">neto</span>
            </div>
            <div className="mt-2 text-[13px] text-net-fg">
              {money.format(finance.income)} cobrado − {money.format(finance.expenses)} gastos
            </div>
            {finance.receivable > 0 && (
              <div className="mt-1 text-[13px] font-semibold text-warning-fg">
                Por cobrar {money.format(finance.receivable)}
              </div>
            )}
          </>
        ) : (
          <div className="mt-2 font-display text-[40px] leading-none font-extrabold text-ink">
            {occupancy}%
            <span className="ml-2.5 font-sans text-sm font-semibold text-net-fg">ocupación</span>
          </div>
        )}
      </div>

      <div
        className={cn("flex flex-col gap-2 sm:w-[260px] sm:shrink-0", !showFinance && "sm:pb-1")}
      >
        <div className="flex items-baseline justify-between gap-3 text-[13px] text-net-fg">
          {showFinance && <span className="font-semibold">Ocupación {occupancy}%</span>}
          <span className="ml-auto">
            {finance.rentedNights} de {finance.days} noches
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
          <div
            className="h-full rounded-full bg-net-bar"
            style={{ width: `${String(Math.min(100, occupancy))}%` }}
          />
        </div>
      </div>
    </section>
  );
}

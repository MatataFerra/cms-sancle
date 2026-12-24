"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef, useState } from "react";

import { CloseIcon, DownloadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, TextInput } from "@/components/ui/field";
import { Reveal, RevealStack } from "@/components/ui/reveal";
import { TogglePills } from "@/components/ui/toggle-pills";
import {
  fullRange,
  rangeFromDays,
  seasonsWithRecords,
  type DateRange,
} from "@/domain/period-report";
import { seasonFor } from "@/domain/season";
import { useProperty } from "@/features/property/property-context";
import { addDays, formatYearMonth, monthBounds, parsePlainDate, type YearMonth } from "@/lib/dates";
import { formatDateWithYear } from "@/lib/format";
import { routes } from "@/lib/routes";

import { DownloadStatusDialog, useReportDownload } from "./download-status";

/** Two separate files: the month's figures, or who rented and how each stay went. */
type Report = "general" | "guests";
const REPORTS: { value: Report; label: string }[] = [
  { value: "general", label: "General" },
  { value: "guests", label: "Por huésped" },
];

type Period = "month" | "season" | "all" | "custom";

/** "Exportar a Excel": pick a period (the month on screen by default) and download it. */
export function ExportDialog({ month }: { month: YearMonth }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const download = useReportDownload();
  return (
    <>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          render={
            <Button ref={trigger}>
              <DownloadIcon size={16} /> Exportar a Excel
            </Button>
          }
        />
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
            <Dialog.Popup className="max-h-full w-full max-w-[460px] overflow-y-auto rounded-card border border-line bg-card text-ink shadow-dock transition-[opacity,transform] duration-200 ease-out outline-none data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 motion-reduce:transition-none">
              <ExportForm
                month={month}
                onDownload={(href) => {
                  setOpen(false);
                  void download.start(href);
                }}
              />
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
      <DownloadStatusDialog {...download} finalFocus={trigger} />
    </>
  );
}

function ExportForm({
  month,
  onDownload,
}: {
  month: YearMonth;
  onDownload: (href: string) => void;
}) {
  const { property, data, today } = useProperty();
  const [report, setReport] = useState<Report>("general");
  const [detailed, setDetailed] = useState(true);
  const [period, setPeriod] = useState<Period>("month");
  const bounds = monthBounds(month);
  const [first, setFirst] = useState<string>(bounds.start);
  const [last, setLast] = useState<string>(addDays(bounds.end, -1));

  const seasonWindow = {
    startMonth: property.seasonStartMonth,
    endMonth: property.seasonEndMonth,
  };
  const seasons = seasonsWithRecords(data, seasonWindow, month);
  // Until one is picked: the season on screen, else the latest one already started.
  const [pickedSeason, setPickedSeason] = useState<string | null>(null);
  const season =
    seasons.find((s) => s.start === pickedSeason) ??
    seasons.find((s) => s.start === seasonFor(month, seasonWindow)?.start) ??
    seasons.findLast((s) => s.start <= today) ??
    seasons[0];
  const monthLabel = formatYearMonth(month);
  const options: { value: Period; label: string }[] = [
    { value: "month", label: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1) },
    ...(season
      ? [{ value: "season" as const, label: seasons.length > 1 ? "Temporada" : season.label }]
      : []),
    { value: "all", label: "Todo" },
    { value: "custom", label: "Elegir fechas" },
  ];

  const from = parsePlainDate(first);
  const to = parsePlainDate(last);
  const range: DateRange | null =
    period === "month"
      ? bounds
      : period === "season"
        ? (season ?? null)
        : period === "all"
          ? fullRange(data, today)
          : from && to && rangeFromDays(from, to);

  return (
    <>
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <Dialog.Title className="font-display text-[22px] leading-tight font-extrabold tracking-[-0.01em]">
            Exportar a Excel
          </Dialog.Title>
          <Dialog.Close
            aria-label="Cerrar"
            className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-input text-ink-3 hover:bg-hover"
          >
            <CloseIcon size={16} />
          </Dialog.Close>
        </div>
        <Dialog.Description render={<div />} className="-mt-2 text-sm leading-relaxed text-ink-3">
          <RevealStack>
            <Reveal show={report === "general"}>
              Resumen, reservas, pagos y gastos de {property.name}. De cada estadía cuentan solo las
              noches del período.
            </Reveal>
            <Reveal show={report === "guests"}>
              Quién alquiló {property.name}, cuánto pagó y qué gastos hubo en cada estadía. De cada
              estadía cuentan solo las noches del período.
            </Reveal>
          </RevealStack>
        </Dialog.Description>
        <TogglePills label="Reporte" options={REPORTS} value={report} onChange={setReport} />
        <Reveal show={report === "guests"}>
          <Checkbox
            label="Incluir el detalle de los gastos"
            checked={detailed}
            onChange={(e) => {
              setDetailed(e.target.checked);
            }}
          />
        </Reveal>
        <div className="text-[13px] font-semibold text-ink-2">Período</div>
        <TogglePills label="Período" options={options} value={period} onChange={setPeriod} />
        <RevealStack>
          {season && seasons.length > 1 && (
            <Reveal show={period === "season"}>
              <TogglePills
                label="Temporada"
                options={seasons.map((s) => ({
                  value: s.start,
                  label: s.label.replace("Temporada ", ""),
                }))}
                value={season.start}
                onChange={setPickedSeason}
              />
            </Reveal>
          )}
          <Reveal show={period === "custom"} className="grid grid-cols-2 gap-3">
            <Field label="Desde">
              <TextInput
                type="date"
                className="px-2.5"
                value={first}
                onChange={(e) => {
                  setFirst(e.target.value);
                }}
              />
            </Field>
            <Field label="Hasta (inclusive)">
              <TextInput
                type="date"
                className="px-2.5"
                value={last}
                onChange={(e) => {
                  setLast(e.target.value);
                }}
              />
            </Field>
          </Reveal>
        </RevealStack>
        {range ? (
          <p className="text-[13px] text-ink-3" aria-live="polite">
            Del {formatDateWithYear(range.start)} al {formatDateWithYear(addDays(range.end, -1))}
          </p>
        ) : (
          // One line, like the range it replaces.
          <p role="alert" className="text-[13px] text-danger-fg">
            {from && to ? "“Hasta” no puede ser anterior a “desde”." : "Completá las dos fechas."}
          </p>
        )}
      </div>
      <div className="flex justify-end border-t border-line-soft bg-subtle px-6 py-4">
        <Button
          variant="ink"
          disabled={!range}
          className="w-full sm:w-auto"
          onClick={() => {
            if (!range) return;
            onDownload(
              routes.exportReport(property.slug, {
                first: range.start,
                last: addDays(range.end, -1),
                ...(report === "guests" && { byGuest: { detailed } }),
              }),
            );
          }}
        >
          <DownloadIcon size={16} /> Descargar
        </Button>
      </div>
    </>
  );
}

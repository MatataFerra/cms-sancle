import type { CellObject, Row, Sheet } from "write-excel-file/universal-single-thread";

import type { Property } from "@/domain/model";
import type { DateRange } from "@/domain/period-report";
import { CURRENCY_LABEL, type Currency } from "@/domain/property-settings";
import { addDays, toEpochDay, type PlainDate } from "@/lib/dates";
import { currencySymbol, formatDateWithYear } from "@/lib/format";

/** Building blocks of the Excel reports: typed cells and tables with filters and totals. */

export type ReportSheet = Sheet<Blob | ArrayBuffer>;
type Value = string | number | PlainDate | null;
type Kind = "text" | "date" | "number" | "money" | "percent";

export type Column<T> = {
  header: string;
  width: number;
  kind: Kind;
  value: (row: T) => Value;
  /** Adds the column up in the last row; it follows Excel's filters. */
  sum?: boolean;
};

export const HEADER = {
  fontWeight: "bold",
  textColor: "#ffffff",
  backgroundColor: "#10282e",
  alignVertical: "center",
  wrap: true,
} as const;
export const TOTAL = { fontWeight: "bold", backgroundColor: "#dfeeea" } as const;

/** XML 1.0 has no room for control characters: one in a note would corrupt the whole file. */
export const cleanText = (text: string) =>
  text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "");

export function cellFor(kind: Kind, value: Value, currency: Currency): CellObject | null {
  if (value === null || value === "") return null;
  switch (kind) {
    case "date":
      return {
        type: Date,
        value: new Date(toEpochDay(value as PlainDate) * 86_400_000),
        format: "dd/mm/yyyy",
        align: "left",
      };
    case "number":
      return { type: Number, value: value as number, format: "#,##0" };
    case "money":
      return { type: Number, value: value as number, format: moneyFormat(currency) };
    case "percent":
      return { type: Number, value: value as number, format: "0%" };
    case "text":
      // Typed as text, so a name or note starting with "=" is never run as a formula.
      return { type: String, value: cleanText(String(value)) };
  }
}

const moneyFormat = (currency: Currency) => `"${currencySymbol(currency)}" #,##0`;

/** Aligned like the values under it. */
export const headerCell = ({ header, kind }: { header: string; kind: Kind }): CellObject => ({
  value: header,
  height: 32,
  align: kind === "text" || kind === "date" ? "left" : "right",
  ...HEADER,
});

/** What opens a report: its title, the period and when it was made, and a blank row. */
export const titleRows = (
  title: string,
  range: DateRange,
  { currency }: Pick<Property, "currency">,
  today: PlainDate,
): Row[] => [
  [{ value: cleanText(title), fontWeight: "bold", fontSize: 16 }],
  [`Período: ${formatDateWithYear(range.start)} al ${formatDateWithYear(addDays(range.end, -1))}`],
  [`Generado el ${formatDateWithYear(today)} · Montos en ${CURRENCY_LABEL[currency]}`],
  [],
];

const columnLetter = (index: number) => String.fromCharCode(65 + index);

export function tableSheet<T>(
  name: string,
  columns: Column<T>[],
  rows: readonly T[],
  currency: Currency,
  {
    footnote,
    title = [],
    details,
  }: {
    footnote?: string;
    /** Rows above the header. */
    title?: Row[];
    /**
     * Rows under each one, breaking it down. They leave column `key` empty, a date in every
     * other row: that's how the total tells them apart and doesn't add the money twice.
     */
    details?: { key: number; rows: (row: T) => Row[] };
  } = {},
): ReportSheet {
  const body = rows.flatMap((row): Row[] => {
    const cells = columns.map((c) => cellFor(c.kind, c.value(row), currency));
    if (!details) return [cells];
    return [cells.map((cell) => cell && { ...cell, fontWeight: "bold" }), ...details.rows(row)];
  });
  const headerRow = title.length + 1;
  const first = headerRow + 1;
  const last = headerRow + body.length;
  const totalFormula = (letter: string) => {
    const amounts = `${letter}${String(first)}:${letter}${String(last)}`;
    if (!details) return `SUBTOTAL(109,${amounts})`;
    const key = columnLetter(details.key);
    return `SUMIF(${key}${String(first)}:${key}${String(last)},">0",${amounts})`;
  };
  const data: Row[] = [...title, columns.map(headerCell), ...body];
  if (rows.length > 0 && columns.some((c) => c.sum)) {
    data.push(
      columns.map((c, i) => {
        if (i === 0) return { value: "Total", ...TOTAL };
        if (!c.sum) return { type: String, ...TOTAL };
        return {
          ...cellFor(
            c.kind,
            rows.reduce((sum, row) => sum + Number(c.value(row)), 0),
            currency,
          ),
          formula: totalFormula(columnLetter(i)),
          ...TOTAL,
        };
      }),
    );
  }
  if (rows.length === 0) data.push(["No hay registros en este período."]);
  if (footnote) data.push([], [{ value: footnote, fontStyle: "italic" }]);
  return {
    sheet: name,
    data,
    columns: columns.map(({ width }) => ({ width })),
    stickyRowsCount: headerRow,
    orientation: "landscape",
    // Filtering or sorting would tear the breakdown rows from theirs.
    ...(rows.length > 0 &&
      !details && {
        autoFilter: {
          from: { row: headerRow, column: 1 },
          to: { row: last, column: columns.length },
        },
      }),
  };
}

export const WORKBOOK_FONT = { fontFamily: "Calibri", fontSize: 11 };

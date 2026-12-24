import type { CellObject, Row, Sheet } from "write-excel-file/universal-single-thread";

import type { Currency } from "@/domain/property-settings";
import { toEpochDay, type PlainDate } from "@/lib/dates";
import { currencySymbol } from "@/lib/format";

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

const columnLetter = (index: number) => String.fromCharCode(65 + index);

export function tableSheet<T>(
  name: string,
  columns: Column<T>[],
  rows: readonly T[],
  currency: Currency,
  footnote?: string,
): ReportSheet {
  const last = rows.length + 1;
  const data: Row[] = [
    columns.map(headerCell),
    ...rows.map((row) => columns.map((c) => cellFor(c.kind, c.value(row), currency))),
  ];
  if (rows.length > 0 && columns.some((c) => c.sum)) {
    data.push(
      columns.map((c, i) => {
        if (i === 0) return { value: "Total", ...TOTAL };
        if (!c.sum) return { type: String, ...TOTAL };
        const letter = columnLetter(i);
        return {
          ...cellFor(
            c.kind,
            rows.reduce((sum, row) => sum + Number(c.value(row)), 0),
            currency,
          ),
          formula: `SUBTOTAL(109,${letter}2:${letter}${String(last)})`,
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
    stickyRowsCount: 1,
    orientation: "landscape",
    ...(rows.length > 0 && {
      autoFilter: { from: { row: 1, column: 1 }, to: { row: last, column: columns.length } },
    }),
  };
}

export const WORKBOOK_FONT = { fontFamily: "Calibri", fontSize: 11 };

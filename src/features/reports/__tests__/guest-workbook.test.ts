import type { CellObject } from "write-excel-file/universal-single-thread";
import { describe, expect, it } from "vitest";

import {
  SEED_PROPERTY_ID,
  seedBookings,
  seedContacts,
  seedExpenses,
  seedPayments,
  seedProperties,
} from "@/data/seed";
import { guestReport } from "@/domain/guest-report";
import { parsePlainDate } from "@/lib/dates";

import { guestReportSheets } from "../guest-workbook";

const date = (text: string) => {
  const parsed = parsePlainDate(text);
  if (!parsed) throw new Error(text);
  return parsed;
};
const own = <T extends { propertyId: string }>(list: readonly T[]) =>
  list.filter((x) => x.propertyId === SEED_PROPERTY_ID);

function sheets(detailed: boolean) {
  const [property] = seedProperties.filter((p) => p.id === SEED_PROPERTY_ID);
  if (!property) throw new Error("no seed property");
  const report = guestReport(
    { bookings: own(seedBookings), expenses: own(seedExpenses), payments: seedPayments },
    { start: date("2026-12-01"), end: date("2027-02-01") },
  );
  const result = guestReportSheets({
    report,
    property,
    contacts: seedContacts,
    today: date("2026-12-24"),
    detailed,
  });
  const rows = ((result[0] as { data?: unknown } | undefined)?.data ?? []) as (
    CellObject | string | null
  )[][];
  const cell = (row: number, column: number) => rows[row]?.[column] as CellObject | null;
  const find = (text: string) =>
    rows.findIndex((r) => r[0] !== null && typeof r[0] === "object" && r[0].value === text);
  return { report, names: result.map((s) => s.sheet), rows, cell, find };
}

/** "Gastos a tu cargo" and "Gastos a cargo del huésped". */
const OWNER = 11;
const GUEST = 12;

describe("guestReportSheets", () => {
  it("opens with the property and the period", () => {
    const { cell, rows } = sheets(false);
    expect(cell(0, 0)?.value).toMatch(/ · Huéspedes$/);
    expect(rows[1]?.[0]).toBe("Período: 1 dic 2026 al 31 ene 2027");
  });

  it("breaks a guest's expenses down under their row, each in the column of who pays", () => {
    const { cell, find } = sheets(true);
    const row = find("Martín Rossi");
    expect([cell(row + 1, 0)?.value, cell(row + 1, OWNER), cell(row + 1, GUEST)?.value]).toEqual([
      "Rotura",
      null,
      15_000,
    ]);
    expect([cell(row + 2, 0)?.value, cell(row + 2, OWNER)?.value]).toEqual(["Servicios", 54_000]);
  });

  it("doesn't count the breakdown twice in the total", () => {
    const { report, cell, find, rows } = sheets(true);
    const total = find("Total");
    expect(cell(total, OWNER)?.value).toBe(report.stays.reduce((sum, s) => sum + s.ownerCost, 0));
    // What the formula sums: rows with a check-in date in column C.
    const summed = rows
      .slice(5, total)
      .filter((r) => r[2])
      .reduce((sum, r) => sum + Number((r[OWNER] as CellObject | null)?.value ?? 0), 0);
    expect(summed).toBe(cell(total, OWNER)?.value);
    expect(cell(total, OWNER)).toMatchObject({
      formula: `SUMIF(C6:C${String(total)},">0",L6:L${String(total)})`,
    });
  });

  it("keeps only the totals without the breakdown", () => {
    const { report, names, find } = sheets(false);
    expect(names).toEqual(["Huéspedes", "Pagos"]);
    expect(find("Total") - 5).toBe(report.stays.length);
    expect(sheets(true).names).toEqual(["Huéspedes", "Pagos", "Gastos por estadía"]);
  });
});

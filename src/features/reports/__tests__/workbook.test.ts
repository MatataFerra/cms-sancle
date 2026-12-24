import type { Row } from "write-excel-file/universal-single-thread";
import { describe, expect, it } from "vitest";

import type { Booking, Property } from "@/domain/model";
import { periodReport } from "@/domain/period-report";
import type { PlainDate } from "@/lib/dates";

import { reportSheets, reportWorkbook } from "../workbook";

const day = (value: string) => value as PlainDate;
const property: Property = {
  id: "p1",
  slug: "choza",
  name: "Choza en La Habana",
  description: null,
  addressBookId: "a1",
  photoId: null,
  currency: "ARS",
  checkInTime: "15:00",
  checkOutTime: "10:00",
  maxGuests: 8,
  suggestedNightlyRate: null,
  seasonStartMonth: 11,
  seasonEndMonth: 3,
};
const stay: Booking = {
  id: "b1",
  propertyId: "p1",
  code: "#0001",
  contactId: "c1",
  checkIn: day("2026-12-28"),
  checkOut: day("2027-01-04"),
  guests: 4,
  status: "confirmed",
  nightlyRate: 100_000,
  customTotal: null,
  deposit: 350_000,
  color: "sea",
  notes: '=HYPERLINK("http://x")\u0001',
};
const contact = {
  id: "c1",
  addressBookId: "a1",
  name: "=1+1",
  phone: "2257 123456",
  email: "ana@ejemplo.invalid",
  city: null,
  createdAt: "2026-12-01T00:00:00Z",
};

function build(bookings: Booking[]) {
  return {
    report: periodReport(
      { bookings, expenses: [], payments: [] },
      { start: day("2026-12-01"), end: day("2027-01-01") },
    ),
    property,
    contacts: [contact],
    today: day("2026-12-24"),
  };
}

function rowsOf(bookings: Booking[], name: string): Row[] {
  const sheet = reportSheets(build(bookings)).find((s) => s.sheet === name);
  if (!sheet || !("data" in sheet)) throw new Error(`No sheet ${name}`);
  return sheet.data;
}

describe("reportSheets", () => {
  it("has the four sheets", () => {
    expect(reportSheets(build([stay])).map((s) => s.sheet)).toEqual([
      "Resumen",
      "Reservas",
      "Pagos",
      "Gastos",
    ]);
  });

  it("writes real dates and the period's share, and totals it", () => {
    const [, row, total] = rowsOf([stay], "Reservas");
    expect(row?.[3]).toMatchObject({ type: Date, value: new Date("2026-12-28T00:00:00Z") });
    expect(row?.[10]).toMatchObject({ value: 4 });
    expect(row?.[11]).toMatchObject({ value: 200_000, format: '"$" #,##0' });
    expect(total?.[11]).toMatchObject({ value: 200_000, formula: "SUBTOTAL(109,L2:L2)" });
  });

  it("keeps names and notes as text, without control characters", () => {
    const [, row] = rowsOf([stay], "Reservas");
    expect(row?.[1]).toEqual({ type: String, value: "=1+1" });
    expect(row?.[13]).toEqual({ type: String, value: '=HYPERLINK("http://x")' });
  });

  it("never includes guest phones or emails", () => {
    const all = JSON.stringify(reportSheets(build([stay])));
    expect(all).not.toContain(contact.phone);
    expect(all).not.toContain(contact.email);
  });

  it("says so when there's nothing in the period", () => {
    expect(rowsOf([], "Reservas")[1]).toEqual(["No hay registros en este período."]);
  });
});

describe("reportWorkbook", () => {
  it.each([[[stay]], [[]]])("produces a zip file", async (bookings) => {
    const file = new Uint8Array(await reportWorkbook(build(bookings)));
    expect([...file.slice(0, 2)]).toEqual([0x50, 0x4b]);
  });
});

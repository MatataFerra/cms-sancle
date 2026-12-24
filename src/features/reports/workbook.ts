import type { Row } from "write-excel-file/universal-single-thread";
import writeExcelFile from "write-excel-file/universal-single-thread";

import type { Contact, Property } from "@/domain/model";
import type { PeriodFinance } from "@/domain/finance";
import type { PeriodReport } from "@/domain/period-report";
import { CURRENCY_LABEL } from "@/domain/property-settings";
import { EXPENSE_CATEGORIES } from "@/domain/vocabulary";
import { STATUS_LABEL } from "@/features/bookings/booking-style";
import { CATEGORY_LABEL } from "@/features/expenses/expense-style";
import { addDays, formatYearMonth, type PlainDate } from "@/lib/dates";
import { formatDateWithYear } from "@/lib/format";

import {
  cellFor,
  cleanText,
  HEADER,
  headerCell,
  tableSheet,
  TOTAL,
  WORKBOOK_FONT,
  type Column,
  type ReportSheet,
} from "./sheet";

/**
 * The period report as an Excel file: Resumen, Reservas, Pagos and Gastos. Dates and amounts
 * are real Excel values, so they can be summed and filtered. No guest phones or emails: the
 * file gets forwarded.
 */

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function summarySheet(report: PeriodReport, property: Property, today: PlainDate): ReportSheet {
  const { currency } = property;
  const columns: Column<{ label: string; finance: PeriodFinance }>[] = [
    { header: "Mes", width: 24, kind: "text", value: (r) => r.label },
    { header: "Días", width: 8, kind: "number", value: (r) => r.finance.days },
    {
      header: "Noches alquiladas",
      width: 12,
      kind: "number",
      value: (r) => r.finance.rentedNights,
    },
    {
      header: "Noches de uso propio",
      width: 13,
      kind: "number",
      value: (r) => r.finance.ownerUseNights,
    },
    { header: "Ocupación", width: 12, kind: "percent", value: (r) => r.finance.occupancy },
    { header: "Cobrado", width: 16, kind: "money", value: (r) => r.finance.income },
    { header: "Gastos", width: 16, kind: "money", value: (r) => r.finance.expenses },
    { header: "Neto", width: 16, kind: "money", value: (r) => r.finance.net },
    { header: "Por cobrar", width: 16, kind: "money", value: (r) => r.finance.receivable },
    {
      header: "Gastos cobrados a huéspedes",
      width: 18,
      kind: "money",
      value: (r) => r.finance.recovered,
    },
  ];
  const cells = (row: { label: string; finance: PeriodFinance }) =>
    columns.map((c) => cellFor(c.kind, c.value(row), currency));
  const money = (value: number) => cellFor("money", value, currency);

  const data: Row[] = [
    [{ value: cleanText(property.name), fontWeight: "bold", fontSize: 16 }],
    [
      `Período: ${formatDateWithYear(report.range.start)} al ${formatDateWithYear(addDays(report.range.end, -1))}`,
    ],
    [`Generado el ${formatDateWithYear(today)} · Montos en ${CURRENCY_LABEL[currency]}`],
    [],
    columns.map(headerCell),
    ...report.months.map(({ month, finance }) =>
      cells({ label: capitalize(formatYearMonth(month)), finance }),
    ),
    cells({ label: "Total", finance: report.total }).map((cell) => ({ ...cell, ...TOTAL })),
    [],
    [
      { value: "Gastos por categoría", ...HEADER },
      { value: "", ...HEADER },
      { value: "Monto", align: "right", ...HEADER },
    ],
    ...EXPENSE_CATEGORIES.map((category): Row => [
      CATEGORY_LABEL[category],
      null,
      money(report.total.expensesByCategory[category]),
    ]),
    [],
    ...[
      "Cobrado es el total cobrado, con la seña incluida.",
      "Si una estadía empieza antes o termina después del período, cuentan solo las noches de adentro y su parte de la plata.",
      "Los gastos cobrados a huéspedes no se restan del neto.",
    ].map((note): Row => [{ value: note, fontStyle: "italic" }]),
  ];
  return {
    sheet: "Resumen",
    data,
    columns: columns.map(({ width }) => ({ width })),
    orientation: "landscape",
  };
}

export function reportSheets({
  report,
  property,
  contacts,
  today,
}: {
  report: PeriodReport;
  property: Property;
  contacts: readonly Contact[];
  today: PlainDate;
}): ReportSheet[] {
  const { currency } = property;
  const names = new Map(contacts.map((c) => [c.id, c.name]));
  const guest = (booking: { contactId: string | null } | undefined) =>
    !booking
      ? ""
      : booking.contactId === null
        ? "Uso propio"
        : (names.get(booking.contactId) ?? "");

  return [
    summarySheet(report, property, today),
    tableSheet(
      "Reservas",
      [
        { header: "Código", width: 10, kind: "text", value: (s) => s.booking.code ?? "—" },
        { header: "Huésped", width: 26, kind: "text", value: (s) => guest(s.booking) },
        { header: "Estado", width: 13, kind: "text", value: (s) => STATUS_LABEL[s.booking.status] },
        { header: "Entrada", width: 12, kind: "date", value: (s) => s.booking.checkIn },
        { header: "Salida", width: 12, kind: "date", value: (s) => s.booking.checkOut },
        { header: "Personas", width: 10, kind: "number", value: (s) => s.booking.guests },
        { header: "Noches (estadía)", width: 11, kind: "number", value: (s) => s.nights },
        { header: "Total (estadía)", width: 15, kind: "money", value: (s) => s.total },
        { header: "Cobrado (estadía)", width: 15, kind: "money", value: (s) => s.collected },
        { header: "Saldo (estadía)", width: 15, kind: "money", value: (s) => s.due },
        {
          header: "Noches en el período",
          width: 12,
          kind: "number",
          value: (s) => s.inPeriod.nights,
          sum: true,
        },
        {
          header: "Cobrado en el período",
          width: 16,
          kind: "money",
          value: (s) => s.inPeriod.collected,
          sum: true,
        },
        {
          header: "Por cobrar en el período",
          width: 16,
          kind: "money",
          value: (s) => s.inPeriod.due,
          sum: true,
        },
        { header: "Notas", width: 40, kind: "text", value: (s) => s.booking.notes },
      ],
      report.stays,
      currency,
    ),
    tableSheet(
      "Pagos",
      [
        { header: "Fecha", width: 12, kind: "date", value: (p) => p.payment.paidOn },
        { header: "Reserva", width: 10, kind: "text", value: (p) => p.booking?.code ?? "" },
        { header: "Huésped", width: 26, kind: "text", value: (p) => guest(p.booking) },
        { header: "Entrada", width: 12, kind: "date", value: (p) => p.booking?.checkIn ?? null },
        { header: "Salida", width: 12, kind: "date", value: (p) => p.booking?.checkOut ?? null },
        { header: "Monto", width: 16, kind: "money", value: (p) => p.payment.amount, sum: true },
      ],
      report.payments,
      currency,
      "Pagos registrados con fecha dentro del período. Las señas no tienen fecha propia: están sumadas en Cobrado, en Reservas y Resumen.",
    ),
    tableSheet(
      "Gastos",
      [
        { header: "Fecha", width: 12, kind: "date", value: (e) => e.date },
        { header: "Categoría", width: 16, kind: "text", value: (e) => CATEGORY_LABEL[e.category] },
        { header: "Descripción", width: 44, kind: "text", value: (e) => e.description },
        { header: "Monto", width: 16, kind: "money", value: (e) => e.amount, sum: true },
        {
          header: "A cargo del huésped",
          width: 13,
          kind: "text",
          value: (e) => (e.chargedToGuest ? "Sí" : "No"),
        },
        {
          header: "Estado",
          width: 13,
          kind: "text",
          value: (e) => (e.pending ? "Pendiente" : "Resuelto"),
        },
      ],
      report.expenses,
      currency,
      "El total incluye los gastos a cargo del huésped, que en Resumen van aparte.",
    ),
  ];
}

export function reportWorkbook(input: Parameters<typeof reportSheets>[0]): Promise<ArrayBuffer> {
  return writeExcelFile(reportSheets(input), WORKBOOK_FONT).toArrayBuffer();
}

import type { Row } from "write-excel-file/universal-single-thread";
import writeExcelFile from "write-excel-file/universal-single-thread";

import type { GuestReport } from "@/domain/guest-report";
import type { Booking, Contact, Expense, Property } from "@/domain/model";
import { CATEGORY_LABEL } from "@/features/expenses/expense-style";

import type { PlainDate } from "@/lib/dates";
import { formatDateWithYear } from "@/lib/format";

import {
  cellFor,
  cleanText,
  tableSheet,
  titleRows,
  WORKBOOK_FONT,
  type Column,
  type ReportSheet,
} from "./sheet";

const DETAIL = { textColor: "#4f6368" } as const;

/**
 * The guest report as an Excel file: Huéspedes and Pagos, plus every expense under its guest
 * and in Gastos por estadía when `detailed`.
 */
export function guestReportSheets({
  report,
  property,
  contacts,
  today,
  detailed,
}: {
  report: GuestReport;
  property: Property;
  contacts: readonly Contact[];
  today: PlainDate;
  detailed: boolean;
}): ReportSheet[] {
  const { currency } = property;
  const names = new Map(contacts.map((c) => [c.id, c.name]));
  const guest = (booking: Booking | undefined) =>
    !booking
      ? "Sin huésped"
      : booking.contactId === null
        ? "Uso propio"
        : (names.get(booking.contactId) ?? "—");
  /** Who and when: the first columns of every sheet. */
  const stayColumns = <T extends { booking: Booking | undefined }>(): Column<T>[] => [
    { header: "Huésped", width: 26, kind: "text", value: (r) => guest(r.booking) },
    { header: "Reserva", width: 10, kind: "text", value: (r) => r.booking?.code ?? "" },
    { header: "Entrada", width: 12, kind: "date", value: (r) => r.booking?.checkIn ?? null },
    { header: "Salida", width: 12, kind: "date", value: (r) => r.booking?.checkOut ?? null },
  ];

  const stayTable: Column<GuestReport["stays"][number]>[] = [
    ...stayColumns<GuestReport["stays"][number]>(),
    { header: "Personas", width: 10, kind: "number", value: (s) => s.booking.guests },
    { header: "Noches (estadía)", width: 11, kind: "number", value: (s) => s.nights },
    { header: "Total (estadía)", width: 15, kind: "money", value: (s) => s.total },
    { header: "Pagó (estadía)", width: 15, kind: "money", value: (s) => s.collected },
    { header: "Debe (estadía)", width: 15, kind: "money", value: (s) => s.due },
    {
      header: "Noches en el período",
      width: 12,
      kind: "number",
      value: (s) => s.inPeriod.nights,
      sum: true,
    },
    {
      header: "Pagó en el período",
      width: 16,
      kind: "money",
      value: (s) => s.inPeriod.collected,
      sum: true,
    },
    {
      header: "Gastos a tu cargo",
      width: 15,
      kind: "money",
      value: (s) => s.ownerCost,
      sum: true,
    },
    {
      header: "Gastos a cargo del huésped",
      width: 16,
      kind: "money",
      value: (s) => s.guestCost,
      sum: true,
    },
    {
      header: "Te quedó en el período",
      width: 16,
      kind: "money",
      value: (s) => s.net,
      sum: true,
    },
  ];
  /** Category, then date and description over the empty cells, and the amount in its column. */
  const expenseRow = (expense: Expense): Row => {
    const amount = expense.chargedToGuest ? "Gastos a cargo del huésped" : "Gastos a tu cargo";
    const text = [
      formatDateWithYear(expense.date),
      expense.description,
      ...(expense.pending ? ["Pendiente"] : []),
    ].join(" · ");
    return stayTable.map(({ header }, i) => {
      if (i === 0) {
        return { type: String, value: CATEGORY_LABEL[expense.category], indent: 2, ...DETAIL };
      }
      if (i === 1) return { type: String, value: cleanText(text), ...DETAIL };
      return header === amount
        ? { ...cellFor("money", expense.amount, currency), ...DETAIL }
        : null;
    });
  };

  const sheets = [
    tableSheet("Huéspedes", stayTable, report.stays, currency, {
      title: titleRows(`${property.name} · Huéspedes`, report.range, property, today),
      ...(detailed && {
        details: {
          key: stayTable.findIndex((c) => c.header === "Entrada"),
          rows: (stay: GuestReport["stays"][number]) => stay.expenses.map(expenseRow),
        },
      }),
      footnote:
        "En el período cuentan solo las noches de adentro y su parte de lo pagado, con la seña incluida. “Te quedó” es lo pagado en el período menos los gastos a tu cargo durante la estadía.",
    }),
    tableSheet(
      "Pagos",
      [
        ...stayColumns<GuestReport["payments"][number]>(),
        {
          header: "Concepto",
          width: 12,
          kind: "text",
          value: (p) => (p.concept === "deposit" ? "Seña" : "Pago"),
        },
        { header: "Fecha", width: 12, kind: "date", value: (p) => p.paidOn },
        { header: "Monto", width: 16, kind: "money", value: (p) => p.amount, sum: true },
      ],
      report.payments,
      currency,
      {
        footnote:
          "Todo lo que pagó cada huésped de la hoja Huéspedes, aunque la fecha caiga fuera del período. La seña no tiene fecha registrada.",
      },
    ),
  ];
  if (!detailed) return sheets;
  return [
    ...sheets,
    tableSheet(
      "Gastos por estadía",
      [
        ...stayColumns<GuestReport["expenses"][number]>(),
        { header: "Fecha", width: 12, kind: "date", value: (e) => e.expense.date },
        {
          header: "Categoría",
          width: 16,
          kind: "text",
          value: (e) => CATEGORY_LABEL[e.expense.category],
        },
        { header: "Descripción", width: 44, kind: "text", value: (e) => e.expense.description },
        { header: "Monto", width: 16, kind: "money", value: (e) => e.expense.amount, sum: true },
        {
          header: "Lo paga",
          width: 12,
          kind: "text",
          value: (e) => (e.expense.chargedToGuest ? "Huésped" : "Vos"),
        },
        {
          header: "Estado",
          width: 13,
          kind: "text",
          value: (e) => (e.expense.pending ? "Pendiente" : "Resuelto"),
        },
      ],
      report.expenses,
      currency,
      {
        footnote:
          "Cada gasto va con quien estaba en la casa ese día; si hubo recambio, con quien se fue. “Sin huésped” son los días en que la casa estaba libre.",
      },
    ),
  ];
}

export function guestReportWorkbook(
  input: Parameters<typeof guestReportSheets>[0],
): Promise<ArrayBuffer> {
  return writeExcelFile(guestReportSheets(input), WORKBOOK_FONT).toArrayBuffer();
}

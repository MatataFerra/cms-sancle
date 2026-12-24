"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { CategoryIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormError, MoneyInput, TextInput } from "@/components/ui/field";
import { TogglePills } from "@/components/ui/toggle-pills";
import { useRepository } from "@/data/hooks";
import { isGuestBooking } from "@/domain/booking";
import { canChargeToGuest, stayForDate } from "@/domain/expense-stay";
import { monthlyFinance } from "@/domain/finance";
import {
  EXPENSE_CATEGORIES,
  expenseInputSchema,
  type Expense,
  type ExpenseCategory,
} from "@/domain/model";
import {
  useCan,
  useGuestName,
  useMoney,
  useOriginLabel,
  useProperty,
} from "@/features/property/property-context";
import { ExportDialog } from "@/features/reports/export-dialog";
import { cn } from "@/lib/cn";
import {
  isInMonth,
  parsePlainDate,
  parseYearMonth,
  yearMonthOf,
  type YearMonth,
} from "@/lib/dates";
import { formatMonthName, formatShortDate } from "@/lib/format";
import { routes } from "@/lib/routes";

import {
  CATEGORY_BG,
  CATEGORY_BORDER,
  CATEGORY_LABEL,
  CATEGORY_TEXT,
  CATEGORY_TINT,
} from "./expense-style";

type Filter = "all" | "pending" | "damage";
const FILTERS = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendientes" },
  { value: "damage", label: "Roturas" },
] as const;

/** Spec §5 "Gastos y roturas": month result, filtered list and the "Registrar" form. */
export function ExpensesScreen() {
  const searchParams = useSearchParams();
  const { data, today } = useProperty();
  const canSeeFinance = useCan("finance:view");
  const canCreate = useCan("expense:create");
  const [filter, setFilter] = useState<Filter>("all");

  const month = parseYearMonth(searchParams.get("mes")) ?? yearMonthOf(today);
  const finance = monthlyFinance(data.bookings, data.expenses, data.payments, month);
  const monthExpenses = data.expenses
    .filter((e) => isInMonth(e.date, month))
    .filter((e) =>
      filter === "pending" ? e.pending : filter === "damage" ? e.category === "damage" : true,
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      {canSeeFinance && (
        <div className="flex justify-end">
          <ExportDialog month={month} />
        </div>
      )}
      <MonthResult month={month} finance={finance} showFinance={canSeeFinance} />
      <div className="flex flex-wrap items-start gap-[22px]">
        <section
          aria-label="Registro del mes"
          className="min-w-0 flex-[999_1_600px] rounded-[22px] border border-line bg-card px-[22px] py-5"
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2.5">
            <h2 className="font-display text-[22px] font-extrabold">Gastos, roturas y problemas</h2>
            <TogglePills label="Filtrar" options={FILTERS} value={filter} onChange={setFilter} />
          </div>
          {monthExpenses.length === 0 ? (
            <p className="mx-1.5 my-2 text-sm text-ink-4">
              No hay registros en este mes con ese filtro.
            </p>
          ) : (
            <ul className="flex flex-col">
              {monthExpenses.map((expense) => (
                <ExpenseRow key={expense.id} expense={expense} />
              ))}
            </ul>
          )}
        </section>
        {canCreate && (
          <ExpenseForm
            key={searchParams.get("nuevo") ?? "form"}
            defaultDate={isInMonth(today, month) ? today : `${month}-01`}
          />
        )}
      </div>
    </>
  );
}

function MonthResult({
  month,
  finance,
  showFinance,
}: {
  month: YearMonth;
  finance: ReturnType<typeof monthlyFinance>;
  showFinance: boolean;
}) {
  const money = useMoney();
  const monthName = formatMonthName(month);
  const base = Math.max(finance.income, finance.expenses, 1);
  const bars = EXPENSE_CATEGORIES.filter((c) => finance.expensesByCategory[c] > 0);

  return (
    <section aria-label="Resultado del mes" className="flex flex-wrap gap-3.5">
      {showFinance && (
        <div className="flex-[1_1_210px] rounded-card-sm border border-line bg-card px-5 py-[18px]">
          <div className="section-label text-ink-4">Cobrado de {monthName}</div>
          <div className="mt-2.5 font-display text-[30px] leading-tight font-extrabold">
            {money.format(finance.income)}
          </div>
          <div className="mt-1.5 text-[13px] text-ink-3">
            {finance.rentedNights} noches alquiladas
            {finance.receivable > 0 && ` · ${money.format(finance.receivable)} por cobrar`}
          </div>
        </div>
      )}
      <div className="flex-[1_1_210px] rounded-card-sm border border-warning-line bg-warning-bg px-5 py-[18px]">
        <div className="section-label text-warning-fg">Gastos y roturas</div>
        <div className="mt-2.5 font-display text-[30px] leading-tight font-extrabold text-warning-strong">
          − {money.format(finance.expenses)}
        </div>
        <div className="mt-1.5 text-[13px] text-warning-fg">
          {money.format(finance.recovered)} recuperado de huéspedes
        </div>
      </div>
      {showFinance && (
        <div className="min-w-0 flex-[2_1_420px] rounded-card-sm bg-inverse px-5 py-[18px] text-on-inverse">
          <div className="flex items-baseline justify-between gap-2.5">
            <div className="section-label text-on-inverse-muted">Neto de {monthName}</div>
            <div className="text-[13px] text-on-inverse-muted">
              Te queda el {Math.round((finance.margin ?? 0) * 100)}% de lo cobrado
            </div>
          </div>
          <div className="mt-2 font-display text-[40px] leading-tight font-extrabold">
            {money.signed(finance.net)}
          </div>
          <div className="mt-3 flex h-3 overflow-hidden rounded-md bg-tide-free">
            <span
              className="bg-net-bar"
              style={{ width: `${String((Math.max(finance.net, 0) * 100) / base)}%` }}
            />
            {bars.map((category) => (
              <span
                key={category}
                title={`${CATEGORY_LABEL[category]} ${money.format(finance.expensesByCategory[category])}`}
                className={CATEGORY_BG[category]}
                style={{ width: `${String((finance.expensesByCategory[category] * 100) / base)}%` }}
              />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-ticket-soft">
            <LegendDot className="bg-net-bar">Neto</LegendDot>
            {bars.map((category) => (
              <LegendDot key={category} className={CATEGORY_BG[category]}>
                {CATEGORY_LABEL[category]} {money.format(finance.expensesByCategory[category])}
              </LegendDot>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function LegendDot({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", className)} />
      {children}
    </span>
  );
}

function ExpenseRow({ expense }: { expense: Expense }) {
  const money = useMoney();
  const { data } = useProperty();
  const repository = useRepository();
  const guestName = useGuestName();
  const canUpdate = useCan("expense:update");
  const canDelete = useCan("expense:delete");
  const stay = stayForDate(data.bookings, expense.date);
  const origin = useOriginLabel()(expense.id, "cargado");

  return (
    <li className="flex flex-wrap items-center gap-3.5 border-t border-line-soft px-1.5 py-3.5">
      <span
        className={cn(
          "flex size-[42px] flex-none items-center justify-center rounded-xl",
          CATEGORY_TINT[expense.category],
          CATEGORY_TEXT[expense.category],
        )}
      >
        <CategoryIcon category={expense.category} size={20} />
      </span>
      <span className="min-w-0 flex-[1_1_240px]">
        <span className="block text-[15px] font-semibold text-ink">{expense.description}</span>
        <span className="mt-0.5 block text-[13px] text-ink-3">
          {formatShortDate(expense.date)} · {CATEGORY_LABEL[expense.category]}
          {stay &&
            (isGuestBooking(stay) ? ` · estadía de ${guestName(stay)}` : " · durante uso propio")}
        </span>
        {origin && <span className="mt-0.5 block text-xs text-ink-4">{origin}</span>}
      </span>
      {expense.chargedToGuest && (
        <span className="rounded-full bg-positive-bg px-[9px] py-1 text-xs font-semibold text-positive-fg">
          Cobrado al huésped
        </span>
      )}
      <span
        className={cn(
          "min-w-[90px] text-right text-[15px] font-semibold",
          expense.amount && !expense.chargedToGuest ? "text-warning-strong" : "text-ink-3",
        )}
      >
        {expense.amount
          ? `${expense.chargedToGuest ? "" : "− "}${money.format(expense.amount)}`
          : "Sin costo aún"}
      </span>
      <button
        type="button"
        disabled={!canUpdate}
        aria-label={expense.pending ? "Marcar como resuelto" : "Marcar como pendiente"}
        onClick={() => void repository.toggleExpensePending(expense.id)}
        className={cn(
          "flex h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold",
          expense.pending
            ? "border-warning-line bg-warning-bg text-warning-fg"
            : "border-net-line bg-net-bg text-positive-fg",
        )}
      >
        <span
          className={cn("size-2 rounded-full", expense.pending ? "bg-accent" : "bg-positive")}
        />
        {expense.pending ? "Pendiente" : "Resuelto"}
      </button>
      {canDelete && (
        <ConfirmDialog
          trigger={
            <button
              type="button"
              aria-label={`Eliminar ${expense.description}`}
              className="flex size-[34px] items-center justify-center rounded-full text-ink-4 hover:bg-hover hover:text-danger-fg"
            >
              ×
            </button>
          }
          title="¿Eliminar el gasto?"
          description="Sale de la lista y de las cuentas del mes."
          details={
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{expense.description}</span>
              <span className="font-semibold">
                {expense.amount === 0 ? "sin costo" : money.format(expense.amount)}
              </span>
            </div>
          }
          confirmLabel="Eliminar gasto"
          pendingLabel="Eliminando…"
          onConfirm={() => repository.deleteExpense(expense.id)}
        />
      )}
    </li>
  );
}

function ExpenseForm({ defaultDate }: { defaultDate: string }) {
  const money = useMoney();
  const router = useRouter();
  const repository = useRepository();
  const guestName = useGuestName();
  const { property, data } = useProperty();

  const blank = {
    category: "damage" as ExpenseCategory,
    description: "",
    date: defaultDate,
    amount: "",
    chargedToGuest: false,
    pending: false,
  };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const date = parsePlainDate(form.date);
  const stay = date ? stayForDate(data.bookings, date) : undefined;
  const chargeable = date ? canChargeToGuest(data.bookings, date) : false;

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = expenseInputSchema.safeParse({
      ...form,
      amount: form.amount.trim() === "" ? 0 : Number(form.amount),
      chargedToGuest: form.chargedToGuest && chargeable,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisá los datos del registro.");
      return;
    }
    const expense = await repository.createExpense(property.id, parsed.data);
    setForm({ ...blank, date: form.date });
    router.push(routes.expenses(property.slug, { month: yearMonthOf(expense.date) }), {
      scroll: false,
    });
  }

  return (
    <form
      aria-label="Registrar gasto"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="flex min-w-0 flex-[1_1_360px] flex-col gap-3.5 rounded-[22px] border border-line bg-card p-[22px]"
    >
      <h2 className="font-display text-[22px] font-extrabold">Registrar</h2>
      <div role="group" aria-label="Categoría" className="grid grid-cols-3 gap-2">
        {EXPENSE_CATEGORIES.map((category) => {
          const active = form.category === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => {
                set({ category });
              }}
              className={cn(
                "flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold",
                // "Otro" is left alone in the last row: a wide, lower button fills it.
                "last:col-span-full last:h-11 last:flex-row last:gap-2",
                active
                  ? cn(
                      "border-[1.5px] text-ink",
                      CATEGORY_BORDER[category],
                      CATEGORY_TINT[category],
                    )
                  : "border border-line bg-card text-ink-2 hover:bg-hover",
              )}
            >
              <CategoryIcon category={category} size={20} className={CATEGORY_TEXT[category]} />
              {CATEGORY_LABEL[category]}
            </button>
          );
        })}
      </div>
      <Field label="Qué pasó o qué se pagó">
        <TextInput
          value={form.description}
          placeholder="Ej.: se rompió la canilla de la cocina"
          onChange={(e) => {
            set({ description: e.target.value });
          }}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha">
          <TextInput
            type="date"
            className="px-2.5"
            value={form.date}
            onChange={(e) => {
              set({ date: e.target.value });
            }}
          />
        </Field>
        <Field label="Monto (ARS)">
          <MoneyInput
            symbol={money.symbol}
            placeholder="0 si aún no hay costo"
            value={form.amount}
            onValueChange={(amount) => {
              set({ amount });
            }}
          />
        </Field>
      </div>
      <div className="rounded-input bg-page px-3 py-2.5 text-[13px] text-ink-2">
        {!stay
          ? `En esa fecha ${property.name} estaba libre.`
          : !isGuestBooking(stay)
            ? "En esa fecha era uso propio."
            : `En esa fecha estaba ${guestName(stay)} (${formatShortDate(stay.checkIn)} → ${formatShortDate(stay.checkOut)}).`}
      </div>
      {chargeable && (
        <Checkbox
          label="Se le cobra al huésped (no resta del neto)"
          checked={form.chargedToGuest}
          onChange={(e) => {
            set({ chargedToGuest: e.target.checked });
          }}
        />
      )}
      <Checkbox
        label="Todavía está pendiente de resolver"
        className="[&_input]:accent-accent"
        checked={form.pending}
        onChange={(e) => {
          set({ pending: e.target.checked });
        }}
      />
      {error && <FormError>{error}</FormError>}
      <Button type="submit" variant="ink" size="lg">
        Guardar registro
      </Button>
    </form>
  );
}

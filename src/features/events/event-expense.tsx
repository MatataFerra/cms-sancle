"use client";

import { Dialog } from "@base-ui/react/dialog";
import { createContext, use, useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox, Field, MoneyInput, Select, TextInput } from "@/components/ui/field";
import { Reveal } from "@/components/ui/reveal";
import { useRepository } from "@/data/hooks";
import type { Result } from "@/data/repository";
import { canChargeToGuest } from "@/domain/expense-stay";
import type { ExpenseCategory, HouseEvent } from "@/domain/model";
import { CategoryOptions } from "@/features/expenses/category-options";
import { useMoney, useProperty } from "@/features/property/property-context";
import { parsePlainDate } from "@/lib/dates";

const AskExpense = createContext<(event: HouseEvent) => void>(() => undefined);

/** Opens "¿Cuánto salió?" for an event. */
export const useAskExpense = () => use(AskExpense);

/**
 * Holds the one "¿Cuánto salió?" dialog of the screen. It lives above the lists because ticking
 * an event takes it out of "Próximos eventos", and a dialog inside its row would go with it.
 */
export function EventExpenseProvider({ children }: { children: ReactNode }) {
  const [event, setEvent] = useState<HouseEvent | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <AskExpense
      value={(asked) => {
        setEvent(asked);
        setOpen(true);
      }}
    >
      {children}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
          <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
            <Dialog.Popup className="max-h-full w-full max-w-[420px] overflow-y-auto rounded-card border border-line bg-card text-ink shadow-dock transition-[opacity,transform] duration-200 ease-out outline-none data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 motion-reduce:transition-none">
              {event && (
                <ExpenseForm
                  event={event}
                  onDone={() => {
                    setOpen(false);
                  }}
                />
              )}
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </AskExpense>
  );
}

type EventExpenseForm = {
  amount: string;
  category: ExpenseCategory;
  date: string;
  chargedToGuest: boolean;
};

function ExpenseForm({ event, onDone }: { event: HouseEvent; onDone: () => void }) {
  const { data, today } = useProperty();
  const money = useMoney();
  const repository = useRepository();
  const [form, setForm] = useState<EventExpenseForm>({
    amount: String(event.plannedExpense?.estimate ?? ""),
    category: event.plannedExpense?.category ?? "other",
    // Paid ahead of the visit: the money left today, not on a day that hasn't come.
    date: event.date < today ? event.date : today,
    chargedToGuest: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setError(null);
  };
  const date = parsePlainDate(form.date);
  const chargeable = date !== null && canChargeToGuest(data.bookings, date);

  const save = (send: () => Promise<Result<void, string>>) => {
    start(async () => {
      try {
        const result = await send();
        if (result.ok) onDone();
        else setError(result.error);
      } catch {
        setError("No pudimos guardarlo. Probá de nuevo.");
      }
    });
  };

  return (
    <form
      noValidate
      onSubmit={(submit) => {
        submit.preventDefault();
        save(() =>
          repository.registerEventExpense(event.id, {
            ...form,
            amount: Number(form.amount),
            chargedToGuest: form.chargedToGuest && chargeable,
          }),
        );
      }}
    >
      <div className="flex flex-col gap-4 p-6 pb-3">
        <div>
          <Dialog.Title className="font-display text-[22px] leading-tight font-extrabold tracking-[-0.01em]">
            ¿Cuánto salió?
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm break-words text-ink-3">
            {event.title}. Se guarda en Gastos.
          </Dialog.Description>
        </div>
        <Field label="Monto">
          <MoneyInput
            symbol={money.symbol}
            value={form.amount}
            onValueChange={(amount) => {
              set({ amount });
            }}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoría">
            <Select
              value={form.category}
              onChange={(e) => {
                set({ category: e.target.value as ExpenseCategory });
              }}
            >
              <CategoryOptions />
            </Select>
          </Field>
          <Field label="Día del pago">
            <TextInput
              type="date"
              className="px-2.5"
              value={form.date}
              onChange={(e) => {
                set({ date: e.target.value });
              }}
            />
          </Field>
        </div>
        <Reveal show={chargeable}>
          <Checkbox
            label="Se le cobra al huésped (no resta del neto)"
            checked={form.chargedToGuest}
            onChange={(e) => {
              set({ chargedToGuest: e.target.checked });
            }}
          />
        </Reveal>
        <p role="alert" className="min-h-5 text-[13px] text-danger-fg">
          {error}
        </p>
      </div>
      <div className="flex flex-col gap-2 border-t border-line-soft bg-subtle px-6 py-4">
        <Button type="submit" variant="ink" disabled={pending} className="w-full">
          {pending ? "Guardando…" : "Cargar gasto"}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button
            disabled={pending}
            onClick={() => {
              save(() =>
                repository.saveEvent({
                  propertyId: event.propertyId,
                  eventId: event.id,
                  input: { ...event, time: event.time ?? "", plannedExpense: null },
                }),
              );
            }}
          >
            No hubo gasto
          </Button>
          <Button disabled={pending} onClick={onDone}>
            Todavía no sé
          </Button>
        </div>
      </div>
    </form>
  );
}

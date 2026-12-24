"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useState, useTransition, type ReactElement } from "react";

import { CloseIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, MoneyInput, Select, TextArea, TextInput } from "@/components/ui/field";
import { Reveal } from "@/components/ui/reveal";
import { TimeInput } from "@/components/ui/time-input";
import { useRepository } from "@/data/hooks";
import type { ExpenseCategory, HouseEvent } from "@/domain/model";
import { CategoryOptions } from "@/features/expenses/category-options";
import { useMoney, useProperty } from "@/features/property/property-context";
import { parsePlainDate, type PlainDate } from "@/lib/dates";
import { parseTimeText } from "@/lib/time-input";

type EventDialogProps = {
  /** The button that opens it. */
  trigger: ReactElement;
  day: PlainDate;
  /** Edits this one; without it, creates another. */
  event?: HouseEvent;
  /** The day it ended up on. */
  onSaved: (day: PlainDate) => void;
};

/** "Agendar evento": what, when and an optional note. Also edits one, e.g. to move it. */
export function EventDialog({ trigger, ...form }: EventDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={trigger} />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
          <Dialog.Popup className="max-h-full w-full max-w-[420px] overflow-y-auto rounded-card border border-line bg-card text-ink shadow-dock transition-[opacity,transform] duration-200 ease-out outline-none data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 motion-reduce:transition-none">
            <EventForm
              {...form}
              onDone={() => {
                setOpen(false);
              }}
            />
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function EventForm({
  day,
  event,
  onSaved,
  onDone,
}: Omit<EventDialogProps, "trigger"> & { onDone: () => void }) {
  const { property } = useProperty();
  const repository = useRepository();
  const money = useMoney();
  const [form, setForm] = useState({
    title: event?.title ?? "",
    date: event?.date ?? (day as string),
    time: event?.time ?? "",
    notes: event?.notes ?? "",
    costs: Boolean(event?.plannedExpense),
    category: event?.plannedExpense?.category ?? "maintenance",
    estimate: String(event?.plannedExpense?.estimate ?? ""),
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setError(null);
  };

  return (
    <form
      noValidate
      onSubmit={(submit) => {
        submit.preventDefault();
        start(async () => {
          let failure: string | null;
          try {
            const result = await repository.saveEvent({
              propertyId: property.id,
              eventId: event?.id,
              input: {
                title: form.title,
                date: form.date,
                time: parseTimeText(form.time) ?? "",
                notes: form.notes.trim() || null,
                plannedExpense: form.costs
                  ? {
                      category: form.category,
                      estimate: form.estimate ? Number(form.estimate) : null,
                    }
                  : null,
              },
            });
            failure = result.ok ? null : result.error;
          } catch {
            failure = "No pudimos guardarlo. Probá de nuevo.";
          }
          if (failure) {
            setError(failure);
            return;
          }
          onDone();
          onSaved(parsePlainDate(form.date) ?? day);
        });
      }}
    >
      <div className="flex flex-col gap-4 p-6 pb-3">
        <div className="flex items-start justify-between gap-3">
          <Dialog.Title className="font-display text-[22px] leading-tight font-extrabold tracking-[-0.01em]">
            {event ? "Editar evento" : "Agendar evento"}
          </Dialog.Title>
          <Dialog.Close
            aria-label="Cerrar"
            className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-input text-ink-3 hover:bg-hover"
          >
            <CloseIcon size={16} />
          </Dialog.Close>
        </div>
        <Field label="Qué va a pasar">
          <TextInput
            placeholder="Ej.: viene el plomero"
            maxLength={120}
            value={form.title}
            onChange={(e) => {
              set({ title: e.target.value });
            }}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Día">
            <TextInput
              type="date"
              className="px-2.5"
              value={form.date}
              onChange={(e) => {
                set({ date: e.target.value });
              }}
            />
          </Field>
          <Field label="Hora">
            <TimeInput
              value={form.time}
              onValueChange={(time) => {
                set({ time });
              }}
            />
          </Field>
        </div>
        <Field label="Nota (opcional)">
          <TextArea
            rows={2}
            maxLength={500}
            placeholder="Ej.: teléfono, quién le abre"
            value={form.notes}
            onChange={(e) => {
              set({ notes: e.target.value });
            }}
          />
        </Field>
        {event?.expenseId ? (
          <p className="text-[13px] text-ink-3">
            Su gasto ya está cargado. Lo que cambies acá no lo modifica.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <Checkbox
              label="Va a tener un gasto"
              checked={form.costs}
              onChange={(e) => {
                set({ costs: e.target.checked });
              }}
            />
            <Reveal show={form.costs}>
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
                <Field label="Estimado (opcional)">
                  <MoneyInput
                    symbol={money.symbol}
                    value={form.estimate}
                    onValueChange={(estimate) => {
                      set({ estimate });
                    }}
                  />
                </Field>
              </div>
              <p className="mt-1.5 text-xs text-ink-4">
                No resta del neto hasta que cargues cuánto salió.
              </p>
            </Reveal>
          </div>
        )}
        {/* Its line is always there, so an error doesn't change the dialog's size. */}
        <p role="alert" className="min-h-5 text-[13px] text-danger-fg">
          {error}
        </p>
      </div>
      <div className="flex justify-end border-t border-line-soft bg-subtle px-6 py-4">
        <Button type="submit" variant="ink" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Guardando…" : event ? "Guardar cambios" : "Agendar"}
        </Button>
      </div>
    </form>
  );
}

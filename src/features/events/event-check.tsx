"use client";

import { useOptimistic, useTransition } from "react";

import { useRepository } from "@/data/hooks";
import type { HouseEvent } from "@/domain/model";
import { useCan } from "@/features/property/property-context";

import { useAskExpense } from "./event-expense";

/** The "it happened" tick of an event; it answers at once and saves behind. */
export function EventCheck({ event }: { event: HouseEvent }) {
  const repository = useRepository();
  const canUpdate = useCan("event:update");
  const canSpend = useCan("expense:create");
  const askExpense = useAskExpense();
  const [done, setDone] = useOptimistic(event.done);
  const [, start] = useTransition();
  return (
    <label className="flex size-11 flex-none cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        aria-label={`Ya ocurrió: ${event.title}`}
        checked={done}
        disabled={!canUpdate}
        onChange={({ target }) => {
          const next = target.checked;
          if (next && canSpend && event.plannedExpense && !event.expenseId) askExpense(event);
          start(async () => {
            setDone(next);
            await repository.setEventDone(event.id, next);
          });
        }}
        className="size-5 accent-positive"
      />
    </label>
  );
}

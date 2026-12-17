"use client";

import { useState, type SubmitEvent } from "react";

import { CheckIcon, CloseIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Field, FormError, MoneyInput, TextInput } from "@/components/ui/field";
import { useRepository } from "@/data/hooks";
import { bookingTotal } from "@/domain/booking";
import type { Booking, Payment } from "@/domain/model";
import { amountDue, depositCollected, paymentsFor } from "@/domain/payments";
import {
  useCan,
  useMoney,
  useOriginLabel,
  useProperty,
} from "@/features/property/property-context";
import { parsePlainDate } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";

/**
 * Deposit + balance payments of a stay. The balance is usually paid in full at check-in,
 * so that's one tap; partial payments are recorded with their amount and date.
 */
export function PaymentsSection({
  booking,
  payments: allPayments,
}: {
  booking: Booking;
  payments: readonly Payment[];
}) {
  const money = useMoney();
  const repository = useRepository();
  const { today } = useProperty();
  const originOf = useOriginLabel();
  const canUpdate = useCan("booking:update");
  const [partial, setPartial] = useState(false);
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState<string>(today);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const payments = paymentsFor(booking.id, allPayments);
  const due = amountDue(booking, allPayments);
  const depositPending = booking.status === "deposit_pending";

  async function record(value: number, date: string) {
    const day = parsePlainDate(date);
    if (!day) {
      setError("Elegí la fecha del pago.");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await repository.recordPayment(booking.id, { amount: value, paidOn: day });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPartial(false);
    setAmount("");
  }

  function onSubmitPartial(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isInteger(value) || value <= 0) {
      setError("Ingresá un monto en pesos, sin decimales.");
      return;
    }
    if (value > due) {
      setError(`Supera lo que falta cobrar (${money.format(due)}).`);
      return;
    }
    void record(value, paidOn);
  }

  return (
    <section
      aria-label="Cobros"
      className="mx-[22px] mt-3 rounded-xl border border-line px-3.5 py-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-semibold">Cobros</h3>
        <span className="text-xs text-ink-4">Total {money.format(bookingTotal(booking))}</span>
      </div>

      <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-ink-2">
        <li className="flex min-h-7 items-center justify-between gap-2">
          <span>Seña</span>
          <span className={depositPending ? "text-warning-fg" : undefined}>
            {depositPending
              ? `${money.format(booking.deposit)} pendiente`
              : money.format(depositCollected(booking))}
          </span>
        </li>
        {payments.map((payment) => (
          <li key={payment.id} className="flex min-h-7 items-center justify-between gap-2">
            <span className="flex flex-col">
              <span>Pago del {formatShortDate(payment.paidOn)}</span>
              {originOf(payment.id, "short") && (
                <span className="text-xs text-ink-4">{originOf(payment.id, "short")}</span>
              )}
            </span>
            <span className="flex items-center gap-1">
              {money.format(payment.amount)}
              {canUpdate && (
                <ConfirmDialog
                  trigger={
                    <button
                      type="button"
                      aria-label={`Borrar el pago de ${money.format(payment.amount)} del ${formatShortDate(payment.paidOn)}`}
                      className="-mr-2 flex size-9 items-center justify-center rounded-lg text-ink-4 hover:bg-hover hover:text-danger-fg"
                    >
                      <CloseIcon size={14} />
                    </button>
                  }
                  title="¿Borrar el pago?"
                  description="Vuelve a sumarse a lo que falta cobrar de esta reserva."
                  details={
                    <div className="flex justify-between gap-3">
                      <span>Pago del {formatShortDate(payment.paidOn)}</span>
                      <span className="font-semibold">{money.format(payment.amount)}</span>
                    </div>
                  }
                  confirmLabel="Borrar pago"
                  pendingLabel="Borrando…"
                  onConfirm={() => repository.removePayment(payment.id)}
                />
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-line-soft pt-2 text-sm font-semibold">
        {due > 0 ? (
          <>
            <span className="text-warning-fg">Falta cobrar</span>
            <span className="text-warning-fg">{money.format(due)}</span>
          </>
        ) : (
          <span className="flex items-center gap-1.5 text-positive-fg">
            <CheckIcon size={16} /> Todo cobrado
          </span>
        )}
      </div>

      {canUpdate && due > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {depositPending && (
            <Button
              variant="warning"
              className="w-full"
              onClick={() => void repository.markDepositPaid(booking.id)}
            >
              Marcar seña como cobrada
            </Button>
          )}
          {!partial ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ink"
                className="flex-[1_1_180px]"
                disabled={saving}
                onClick={() => void record(due, today)}
              >
                {depositPending ? "Cobrar el total" : "Cobrar saldo"} ({money.format(due)})
              </Button>
              <Button
                variant="outline"
                className="flex-[1_1_120px]"
                onClick={() => {
                  setPartial(true);
                  setError(null);
                }}
              >
                Pago parcial
              </Button>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmitPartial} className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Monto">
                  <MoneyInput
                    symbol={money.symbol}
                    autoFocus
                    value={amount}
                    onValueChange={(digits) => {
                      setAmount(digits);
                      setError(null);
                    }}
                  />
                </Field>
                <Field label="Fecha">
                  <TextInput
                    type="date"
                    className="px-2"
                    value={paidOn}
                    onChange={(e) => {
                      setPaidOn(e.target.value);
                    }}
                  />
                </Field>
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="ink" className="flex-1" disabled={saving}>
                  {saving ? "Guardando…" : "Registrar pago"}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setPartial(false);
                    setError(null);
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}
          {error && <FormError>{error}</FormError>}
        </div>
      )}
    </section>
  );
}

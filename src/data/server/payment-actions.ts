"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";

import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { isGuestBooking } from "@/domain/booking";
import { paymentInputSchema } from "@/domain/model";
import { amountDue } from "@/domain/payments";
import { formatMoney } from "@/lib/format";

import type { Result } from "../repository";
import { authorize, ForbiddenError } from "./authorize";
import { toBooking, toPayment } from "./mappers";

const uuid = z.uuid();

/** Records money received for a booking's balance; never more than what's still owed. */
export async function recordPaymentAction(
  bookingId: string,
  rawInput: unknown,
): Promise<Result<void, string>> {
  const input = paymentInputSchema.safeParse(rawInput);
  if (!input.success)
    return { ok: false, error: input.error.issues[0]?.message ?? "Revisá el monto." };
  const id = uuid.parse(bookingId);

  const found = await db.query.booking.findFirst({ where: (b, { eq }) => eq(b.id, id) });
  if (!found) throw new ForbiddenError();
  const { user } = await authorize(found.propertyId, "booking:update");
  const property = await db.query.property.findFirst({
    columns: { currency: true },
    where: (p, { eq }) => eq(p.id, found.propertyId),
  });

  const result = await db.transaction(async (tx) => {
    // Lock the booking so two payments at once can't both fit in the same balance.
    const [locked] = await tx
      .select()
      .from(schema.booking)
      .where(eq(schema.booking.id, id))
      .for("update");
    if (!locked) throw new ForbiddenError();
    const booking = toBooking(locked);
    if (!isGuestBooking(booking))
      return { ok: false as const, error: "El uso propio no lleva cobros." };
    const payments = await tx
      .select()
      .from(schema.bookingPayment)
      .where(eq(schema.bookingPayment.bookingId, id));
    const due = amountDue(booking, payments.map(toPayment));
    if (input.data.amount > due) {
      return {
        ok: false as const,
        error:
          due === 0
            ? "Esta estadía ya está cobrada."
            : `Supera lo que falta cobrar (${formatMoney(due, property?.currency)}).`,
      };
    }
    await tx
      .insert(schema.bookingPayment)
      .values({ bookingId: id, ...input.data, createdBy: user.id });
    return { ok: true as const, value: undefined };
  });
  if (result.ok) refresh();
  return result;
}

export async function removePaymentAction(paymentId: string) {
  const id = uuid.parse(paymentId);
  const row = await db.query.bookingPayment.findFirst({
    where: (p, { eq }) => eq(p.id, id),
    with: { booking: { columns: { propertyId: true } } },
  });
  if (!row) throw new ForbiddenError();
  await authorize(row.booking.propertyId, "booking:update");
  await db.delete(schema.bookingPayment).where(eq(schema.bookingPayment.id, id));
  refresh();
}

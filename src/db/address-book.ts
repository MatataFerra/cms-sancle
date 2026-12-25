import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";

import type { Tx } from "./client";
import * as schema from "./schema";

/** The user's own agenda, shared by every property they create. Created the first time. */
export async function personalAgendaId(tx: Tx, userId: string): Promise<string> {
  const [row] = await tx
    .insert(schema.addressBook)
    .values({ id: uuidv7(), ownerId: userId })
    // A no-op update, so the existing row comes back.
    .onConflictDoUpdate({ target: schema.addressBook.ownerId, set: { ownerId: userId } })
    .returning({ id: schema.addressBook.id });
  if (!row) throw new Error("Could not get the user's agenda.");
  return row.id;
}

/** Serializes everything that touches an agenda's guests, until the transaction ends. */
export async function lockAgenda(tx: Tx, agendaId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${agendaId}))`);
}

/**
 * Takes a property out of agenda `from` and gives it one of its own, with only the guests of
 * its bookings. Never another person's agenda: that would show all their guests to everyone
 * who works on this property. The old agenda keeps its copy. The caller holds the property's
 * row lock, so no booking is saved meanwhile.
 */
export async function splitAgenda(tx: Tx, propertyId: string, from: string) {
  await lockAgenda(tx, from);
  const agendaId = uuidv7();
  await tx.insert(schema.addressBook).values({ id: agendaId });

  const guests = await tx.query.contact.findMany({
    where: (c) =>
      inArray(
        c.id,
        tx
          .select({ id: schema.booking.contactId })
          .from(schema.booking)
          .where(eq(schema.booking.propertyId, propertyId)),
      ),
  });
  for (const guest of guests) {
    const id = uuidv7();
    await tx.insert(schema.contact).values({ ...guest, id, addressBookId: agendaId });
    await tx
      .update(schema.booking)
      .set({ contactId: id })
      .where(
        and(eq(schema.booking.propertyId, propertyId), eq(schema.booking.contactId, guest.id)),
      );
  }
  await tx
    .update(schema.property)
    .set({ addressBookId: agendaId })
    .where(eq(schema.property.id, propertyId));
}

/**
 * Deletes an agenda that belonged to a single, just deleted property, guests included: nobody
 * could see them anymore. A person's agenda is left alone.
 */
export async function deleteOwnerlessAgenda(tx: Tx, agendaId: string) {
  await tx
    .delete(schema.addressBook)
    .where(and(eq(schema.addressBook.id, agendaId), isNull(schema.addressBook.ownerId)));
}

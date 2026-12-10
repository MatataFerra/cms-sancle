import "server-only";

import { and, eq, inArray, or, sql } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";

import { db, type Tx } from "@/db/client";
import * as schema from "@/db/schema";
import { agendaHeir } from "@/domain/agenda";
import type { MemberRole } from "@/domain/permissions";

type RevokeResult = { ok: true } | { ok: false; error: string };

/**
 * Takes `userId` out of a property and closes every way back in, in one transaction:
 *
 * - the property row is locked, so two owners removing each other can't both pass the
 *   "at least one owner" check;
 * - invitations to the property that the removed person sent, or that are addressed to them,
 *   are deleted (otherwise the next sign-in would turn them back into a membership);
 * - if the property used the removed person's agenda, it moves to an owner who stays — the
 *   one doing the removal, or another owner when people remove themselves — taking only the
 *   guests of its own bookings.
 *
 * `refuseRole` refuses the removal when the target has a role the caller can't remove here.
 */
export async function revokeMembership({
  propertyId,
  userId,
  newAgendaHolder,
  refuseRole,
}: {
  propertyId: string;
  userId: string;
  newAgendaHolder: string;
  refuseRole?: { role: MemberRole; error: string };
}): Promise<RevokeResult> {
  return db.transaction(async (tx) => {
    const [property] = await tx
      .select({ addressBookId: schema.property.addressBookId })
      .from(schema.property)
      .where(eq(schema.property.id, propertyId))
      .for("update");
    if (!property) return { ok: true };

    const members = await tx.query.member.findMany({
      where: (m, { eq }) => eq(m.propertyId, propertyId),
    });
    const target = members.find((m) => m.userId === userId);
    if (!target) return { ok: true };
    if (target.role === refuseRole?.role) {
      return { ok: false, error: refuseRole.error };
    }
    if (target.role === "owner" && members.filter((m) => m.role === "owner").length === 1) {
      return { ok: false, error: "La propiedad tiene que tener al menos un propietario." };
    }

    await tx
      .delete(schema.member)
      .where(and(eq(schema.member.propertyId, propertyId), eq(schema.member.userId, userId)));

    const removed = await tx.query.user.findFirst({
      columns: { email: true },
      where: (u, { eq }) => eq(u.id, userId),
    });
    await tx
      .delete(schema.invitation)
      .where(
        and(
          eq(schema.invitation.propertyId, propertyId),
          or(
            eq(schema.invitation.invitedBy, userId),
            removed ? eq(schema.invitation.email, removed.email.toLowerCase()) : undefined,
          ),
        ),
      );

    if (property.addressBookId === userId) {
      const heir = agendaHeir(members, userId, newAgendaHolder);
      // Unreachable while the "at least one owner" check above holds; never keep the agenda.
      if (!heir) throw new Error("No owner left to hold the property's agenda.");
      await moveAgenda(tx, propertyId, userId, heir);
    }
    return { ok: true };
  });
}

/**
 * Points the property at `to`'s agenda. Its bookings' guests are copied over (or matched by
 * name with a guest already there); the old agenda keeps its own copy for the old holder.
 */
async function moveAgenda(tx: Tx, propertyId: string, from: string, to: string) {
  // Same per-agenda lock saveBookingAction takes before touching contacts.
  for (const book of [from, to].sort()) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${book}))`);
  }
  const bookings = await tx.query.booking.findMany({
    columns: { contactId: true },
    where: (b, { eq }) => eq(b.propertyId, propertyId),
  });
  const contactIds = [...new Set(bookings.flatMap((b) => (b.contactId ? [b.contactId] : [])))];
  const guests =
    contactIds.length === 0
      ? []
      : await tx.query.contact.findMany({ where: (c) => inArray(c.id, contactIds) });
  const existing = await tx.query.contact.findMany({
    where: (c, { eq }) => eq(c.addressBookId, to),
  });
  const byName = new Map(existing.map((c) => [c.name.toLowerCase(), c.id]));

  for (const guest of guests) {
    const key = guest.name.toLowerCase();
    let newId = byName.get(key);
    if (!newId) {
      newId = uuidv7();
      await tx.insert(schema.contact).values({
        id: newId,
        addressBookId: to,
        name: guest.name,
        phone: guest.phone,
        email: guest.email,
        city: guest.city,
        createdAt: guest.createdAt,
      });
      byName.set(key, newId);
    }
    await tx
      .update(schema.booking)
      .set({ contactId: newId })
      .where(
        and(eq(schema.booking.propertyId, propertyId), eq(schema.booking.contactId, guest.id)),
      );
  }
  await tx
    .update(schema.property)
    .set({ addressBookId: to })
    .where(eq(schema.property.id, propertyId));
}

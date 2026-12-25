import "server-only";

import { and, eq, or } from "drizzle-orm";

import { splitAgenda } from "@/db/address-book";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import type { MemberRole } from "@/domain/permissions";

type RevokeResult = { ok: true } | { ok: false; error: string };

/**
 * Takes `userId` out of a property and closes every way back in, in one transaction:
 *
 * - the property row is locked, so two owners removing each other can't both pass the
 *   "at least one owner" check;
 * - invitations to the property that the removed person sent, or that are addressed to them,
 *   are deleted (otherwise the next sign-in would turn them back into a membership);
 * - if the property used the removed person's agenda, it gets one of its own with the guests
 *   of its bookings. It never takes over the agenda of an owner who stays: that would show
 *   all their guests to everyone here.
 *
 * `refuseRole` refuses the removal when the target has a role the caller can't remove here.
 */
export async function revokeMembership({
  propertyId,
  userId,
  refuseRole,
}: {
  propertyId: string;
  userId: string;
  refuseRole?: { role: MemberRole; error: string };
}): Promise<RevokeResult> {
  return db.transaction(async (tx) => {
    const [property] = await tx
      .select({
        addressBookId: schema.property.addressBookId,
        agendaOwnerId: schema.addressBook.ownerId,
      })
      .from(schema.property)
      .innerJoin(schema.addressBook, eq(schema.addressBook.id, schema.property.addressBookId))
      .where(eq(schema.property.id, propertyId))
      .for("update", { of: schema.property });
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

    if (property.agendaOwnerId === userId) {
      await splitAgenda(tx, propertyId, property.addressBookId);
    }
    return { ok: true };
  });
}

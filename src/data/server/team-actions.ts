"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";

import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { teamInvitationInputSchema } from "@/domain/team";

import { authorize, ForbiddenError } from "./authorize";
import { sendInvitation } from "./send-invitation";

type FormResult = { ok: true } | { ok: false; error: string };

const uuid = z.uuid();

/** Checks `member:manage` on every property; returns the caller. */
async function authorizeAll(propertyIds: readonly string[]) {
  const [first] = await Promise.all(
    propertyIds.map((id) => authorize(uuid.parse(id), "member:manage")),
  );
  if (!first) throw new ForbiddenError();
  return first.user;
}

/** One invitation (one email, one link) for several properties. */
export async function inviteTeamAction(input: unknown): Promise<FormResult> {
  const parsed = teamInvitationInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisá los datos." };
  }
  const inviter = await authorizeAll(parsed.data.propertyIds);
  const result = await sendInvitation({ ...parsed.data, inviter });
  refresh();
  return result.ok ? { ok: true } : result;
}

/**
 * Gives or takes an existing team member's admin access to one property. Only people already
 * in the caller's team (members of a property they manage) can be added; owners are left to
 * the property's Miembros screen.
 */
export async function setTeamAccessAction(
  userId: string,
  propertyId: string,
  enabled: boolean,
): Promise<FormResult> {
  const { user } = await authorize(uuid.parse(propertyId), "member:manage");
  const target = z.string().min(1).parse(userId);
  if (target === user.id) return { ok: false, error: "No podés cambiar tu propio acceso." };

  const current = await db.query.member.findFirst({
    where: (m, { and, eq }) => and(eq(m.propertyId, propertyId), eq(m.userId, target)),
  });

  if (!enabled) {
    if (!current) return { ok: true };
    if (current.role === "owner") {
      return {
        ok: false,
        error: "A un propietario se lo saca desde Miembros de esa propiedad.",
      };
    }
    await db
      .delete(schema.member)
      .where(and(eq(schema.member.propertyId, propertyId), eq(schema.member.userId, target)));
    refresh();
    return { ok: true };
  }

  if (current) return { ok: true };
  const managed = await db
    .select({ propertyId: schema.member.propertyId })
    .from(schema.member)
    .where(and(eq(schema.member.userId, user.id), eq(schema.member.role, "owner")));
  const inTeam = await db.query.member.findFirst({
    columns: { userId: true },
    where: (m, { and, eq }) =>
      and(
        eq(m.userId, target),
        inArray(
          m.propertyId,
          managed.map((m) => m.propertyId),
        ),
      ),
  });
  if (!inTeam) throw new ForbiddenError();
  await db
    .insert(schema.member)
    .values({ propertyId, userId: target, role: "admin" })
    .onConflictDoNothing();
  refresh();
  return { ok: true };
}

async function batchRows(batchId: string) {
  const rows = await db.query.invitation.findMany({
    where: (i, { eq }) => eq(i.batchId, uuid.parse(batchId)),
  });
  if (rows.length === 0) return null;
  const user = await authorizeAll(rows.map((r) => r.propertyId));
  return { rows, user };
}

export async function cancelTeamInvitationAction(batchId: string) {
  const found = await batchRows(batchId);
  if (!found) return;
  await db.delete(schema.invitation).where(eq(schema.invitation.batchId, batchId));
  refresh();
}

/** Sends the same invitation again with a fresh link and expiry. */
export async function resendTeamInvitationAction(batchId: string): Promise<FormResult> {
  const found = await batchRows(batchId);
  const first = found?.rows[0];
  if (!found || !first) return { ok: false, error: "La invitación ya no existe." };
  const result = await sendInvitation({
    email: first.email,
    role: first.role,
    propertyIds: found.rows.map((r) => r.propertyId),
    inviter: found.user,
  });
  refresh();
  return result.ok ? { ok: true } : result;
}

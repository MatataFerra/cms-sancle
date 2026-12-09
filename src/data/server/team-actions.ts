"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { can, MEMBER_ROLES } from "@/domain/permissions";
import { MAX_TEAM_PROPERTIES, teamInvitationInputSchema } from "@/domain/team";

import { authorize, ForbiddenError } from "./authorize";
import { revokeMembership } from "./revoke-member";
import { sendInvitation } from "./send-invitation";

type FormResult = { ok: true } | { ok: false; error: string };

const uuid = z.uuid();

const MANAGER_ROLES = MEMBER_ROLES.filter((role) => can(role, "member:manage"));

/**
 * Checks `member:manage` (owner) on every property with one query, so a long list costs the
 * database one round trip, not one per id. Returns the caller.
 */
async function authorizeAll(propertyIds: readonly string[]) {
  const ids = [...new Set(propertyIds.map((id) => uuid.parse(id)))];
  const user = await getCurrentUser();
  if (ids.length === 0 || ids.length > MAX_TEAM_PROPERTIES) throw new ForbiddenError();
  const owned = await db
    .select({ propertyId: schema.member.propertyId })
    .from(schema.member)
    .where(
      and(
        eq(schema.member.userId, user.id),
        inArray(schema.member.propertyId, ids),
        // Same rule as can(role, "member:manage").
        inArray(schema.member.role, MANAGER_ROLES),
      ),
    );
  if (owned.length !== ids.length) throw new ForbiddenError();
  return user;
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
    const result = await revokeMembership({
      propertyId,
      userId: target,
      newAgendaHolder: user.id,
      refuseRole: {
        role: "owner",
        error: "A un propietario se lo saca desde Miembros de esa propiedad.",
      },
    });
    if (result.ok) refresh();
    return result;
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
  const targetUser = await db.query.user.findFirst({
    columns: { email: true },
    where: (u, { eq }) => eq(u.id, target),
  });
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.member)
      .values({ propertyId, userId: target, role: "admin" })
      .onConflictDoNothing();
    // Access granted directly uses up a pending invitation for the same property, so it can't
    // bring them back after a later removal.
    if (targetUser) {
      await tx
        .delete(schema.invitation)
        .where(
          and(
            eq(schema.invitation.propertyId, propertyId),
            eq(schema.invitation.email, targetUser.email.toLowerCase()),
          ),
        );
    }
  });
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

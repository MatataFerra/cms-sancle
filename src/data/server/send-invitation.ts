import "server-only";

import { and, eq, gt, inArray } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";

import type { CurrentUser } from "@/auth/current-user";
import { sendEmail } from "@/auth/email";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { isThrowawayEmail, THROWAWAY_EMAIL_MESSAGE } from "@/domain/email";
import type { MemberRole } from "@/domain/permissions";
import { INVITATION_TTL_DAYS, ROLE_LABEL } from "@/domain/property";
import { joinNames } from "@/domain/team";
import { InvitationEmail } from "@/emails/invitation-email";
import { env } from "@/env";
import { routes } from "@/lib/routes";

type Result = { ok: true; invited: number } | { ok: false; error: string };

const TTL_MS = INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000;
/** Re-sending to the same person waits this long, so a click loop can't flood their inbox. */
const RESEND_COOLDOWN_MS = 10 * 60 * 1000;
/** Invitation emails one person can send per day: far above real use, well below abuse. */
const DAILY_LIMIT = 30;

/**
 * Outgoing invitation mail goes out from our domain and shares the Resend quota with sign-up
 * and password emails, so it's metered. Rows store `expiresAt = sentAt + TTL`, which gives the
 * send time without another column. Returns the error to show, or null.
 */
async function throttle(inviterId: string, email: string, propertyIds: string[]) {
  const now = Date.now();
  const recent = await db.query.invitation.findFirst({
    columns: { id: true },
    where: (i, { and, eq, gt, inArray }) =>
      and(
        eq(i.email, email),
        inArray(i.propertyId, propertyIds),
        gt(i.expiresAt, new Date(now + TTL_MS - RESEND_COOLDOWN_MS)),
      ),
  });
  if (recent) {
    return "Ya le mandamos una invitación hace un rato. Esperá unos minutos para reenviarla.";
  }
  const today = await db
    .selectDistinct({ batchId: schema.invitation.batchId })
    .from(schema.invitation)
    .where(
      and(
        eq(schema.invitation.invitedBy, inviterId),
        gt(schema.invitation.expiresAt, new Date(now + TTL_MS - 24 * 60 * 60 * 1000)),
      ),
    );
  if (today.length >= DAILY_LIMIT) {
    return "Llegaste al límite de invitaciones por hoy. Probá de nuevo mañana.";
  }
  return null;
}

/**
 * Invites `email` to `propertyIds` in one batch: one email, one link, accepted once. Properties
 * where they're already a member are skipped; re-inviting moves a pending invitation into the
 * new batch. Callers must have checked `member:manage` on every property.
 */
export async function sendInvitation(args: {
  email: string;
  role: MemberRole;
  propertyIds: string[];
  inviter: CurrentUser;
}): Promise<Result> {
  const { email, role, inviter } = args;
  if (isThrowawayEmail(email)) return { ok: false, error: THROWAWAY_EMAIL_MESSAGE };
  const already = await db
    .select({ propertyId: schema.member.propertyId })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(and(inArray(schema.member.propertyId, args.propertyIds), eq(schema.user.email, email)));
  const skip = new Set(already.map((m) => m.propertyId));
  const propertyIds = args.propertyIds.filter((id) => !skip.has(id));
  if (propertyIds.length === 0) {
    return {
      ok: false,
      error:
        args.propertyIds.length === 1
          ? "Esa persona ya es miembro."
          : "Esa persona ya tiene acceso a esas propiedades.",
    };
  }

  const throttled = await throttle(inviter.id, email, propertyIds);
  if (throttled) return { ok: false, error: throttled };

  const batchId = uuidv7();
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db
    .insert(schema.invitation)
    .values(
      propertyIds.map((propertyId) => ({
        propertyId,
        email,
        role,
        invitedBy: inviter.id,
        expiresAt,
        batchId,
      })),
    )
    .onConflictDoUpdate({
      target: [schema.invitation.propertyId, schema.invitation.email],
      set: { role, invitedBy: inviter.id, expiresAt, batchId },
    });
  const properties = await db.query.property.findMany({
    columns: { name: true },
    where: (p) => inArray(p.id, propertyIds),
  });
  const names = joinNames(properties.map((p) => p.name).sort((a, b) => a.localeCompare(b, "es")));

  try {
    await sendEmail({
      to: email,
      subject: `Te invitaron a ${names}`,
      template: InvitationEmail({
        inviterName: inviter.name,
        propertyName: names,
        roleLabel: ROLE_LABEL[role].toLowerCase(),
        url: new URL(routes.invitation(batchId), env.BETTER_AUTH_URL).toString(),
      }),
    });
  } catch (error) {
    console.error(error);
    return {
      ok: false,
      error: "Guardamos la invitación, pero no pudimos mandar el mail. Probá reenviarla.",
    };
  }
  return { ok: true, invited: propertyIds.length };
}

"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/auth/current-user";
import { personalAgendaId } from "@/db/address-book";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { invitationInputSchema, propertyInputSchema, slugify } from "@/domain/property";
import {
  LIMIT_MESSAGE,
  MAX_NEW_PROPERTIES_PER_DAY,
  MAX_OWNED_PROPERTIES,
} from "@/domain/usage-limits";
import { routes } from "@/lib/routes";

import { authorize, ForbiddenError } from "./authorize";
import { consumeQuota, DAY } from "./quota";
import { revokeMembership } from "./revoke-member";
import { sendInvitation } from "./send-invitation";

type FormResult = { ok: true } | { ok: false; error: string };

const uuid = z.uuid();

function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Revisá los datos.";
}

/** Creates a property owned by the signed-in user and opens its calendar. */
export async function createPropertyAction(input: unknown): Promise<FormResult> {
  const user = await getCurrentUser();
  const parsed = propertyInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const owned = await db.$count(
    schema.member,
    and(eq(schema.member.userId, user.id), eq(schema.member.role, "owner")),
  );
  if (owned >= MAX_OWNED_PROPERTIES) return { ok: false, error: LIMIT_MESSAGE.ownedProperties };
  if (!(await consumeQuota(`property-new:${user.id}`, MAX_NEW_PROPERTIES_PER_DAY, DAY))) {
    return { ok: false, error: LIMIT_MESSAGE.newPropertiesPerDay };
  }

  const base = slugify(parsed.data.name) || "propiedad";
  const slug = await db.transaction(async (tx) => {
    // First free slug: base, base-2, base-3…
    const taken = await tx
      .select({ slug: schema.property.slug })
      .from(schema.property)
      .where(sql`${schema.property.slug} = ${base} or ${schema.property.slug} like ${`${base}-%`}`);
    // "nueva" is the /propiedades/nueva route.
    const used = new Set(["nueva", ...taken.map((row) => row.slug)]);
    let candidate = base;
    for (let n = 2; used.has(candidate); n++) candidate = `${base}-${String(n)}`;

    const [created] = await tx
      .insert(schema.property)
      // The creator's agenda: their other properties' guests show up here too.
      .values({
        ...parsed.data,
        slug: candidate,
        addressBookId: await personalAgendaId(tx, user.id),
      })
      .returning({ id: schema.property.id });
    if (!created) throw new Error("No se pudo crear la propiedad.");
    await tx
      .insert(schema.member)
      .values({ propertyId: created.id, userId: user.id, role: "owner" });
    return candidate;
  });
  redirect(routes.calendar(slug));
}

/** Invites (or re-invites) an email to one property; see sendInvitation. */
export async function inviteMemberAction(propertyId: string, input: unknown): Promise<FormResult> {
  const { user } = await authorize(uuid.parse(propertyId), "member:manage");
  const parsed = invitationInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const result = await sendInvitation({ ...parsed.data, propertyIds: [propertyId], inviter: user });
  refresh();
  return result;
}

export async function cancelInvitationAction(invitationId: string) {
  const invite = await db.query.invitation.findFirst({
    columns: { propertyId: true },
    where: (i, { eq }) => eq(i.id, uuid.parse(invitationId)),
  });
  if (!invite) return;
  await authorize(invite.propertyId, "member:manage");
  await db.delete(schema.invitation).where(eq(schema.invitation.id, invitationId));
  refresh();
}

export async function removeMemberAction(propertyId: string, userId: string): Promise<FormResult> {
  await authorize(uuid.parse(propertyId), "member:manage");
  const result = await revokeMembership({ propertyId, userId: z.string().min(1).parse(userId) });
  if (result.ok) refresh();
  return result;
}

/**
 * Joins the signed-in user to every property of the invitation. The email must match and be
 * verified, the same as the automatic acceptance on sign-in.
 */
export async function acceptInvitationAction(batchId: string): Promise<FormResult> {
  const user = await getCurrentUser();
  if (!user.emailVerified) throw new ForbiddenError();
  const rows = await db.query.invitation.findMany({
    where: (i, { eq }) => eq(i.batchId, uuid.parse(batchId)),
    with: { property: { columns: { slug: true } } },
  });
  const live = rows.filter((r) => r.expiresAt.getTime() > Date.now());
  const first = live[0];
  if (!first) return { ok: false, error: "La invitación venció o ya no existe." };
  if (first.email !== user.email.toLowerCase()) throw new ForbiddenError();

  await db.transaction(async (tx) => {
    await tx
      .insert(schema.member)
      .values(live.map((r) => ({ propertyId: r.propertyId, userId: user.id, role: r.role })))
      .onConflictDoNothing();
    await tx.delete(schema.invitation).where(eq(schema.invitation.batchId, first.batchId));
  });
  redirect(live.length === 1 ? routes.calendar(first.property.slug) : routes.properties());
}

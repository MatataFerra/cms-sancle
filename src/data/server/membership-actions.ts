"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/auth/current-user";
import { sendEmail } from "@/auth/email";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import {
  INVITATION_TTL_DAYS,
  invitationInputSchema,
  propertyInputSchema,
  ROLE_LABEL,
  slugify,
} from "@/domain/property";
import { InvitationEmail } from "@/emails/invitation-email";
import { env } from "@/env";
import { routes } from "@/lib/routes";

import { authorize, ForbiddenError } from "./authorize";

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
      .values({ ...parsed.data, slug: candidate, addressBookId: user.id })
      .returning({ id: schema.property.id });
    if (!created) throw new Error("No se pudo crear la propiedad.");
    await tx
      .insert(schema.member)
      .values({ propertyId: created.id, userId: user.id, role: "owner" });
    return candidate;
  });
  redirect(routes.calendar(slug));
}

/** Invites (or re-invites) an email to a property and sends the email. */
export async function inviteMemberAction(propertyId: string, input: unknown): Promise<FormResult> {
  const { user } = await authorize(uuid.parse(propertyId), "member:manage");
  const parsed = invitationInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { email, role } = parsed.data;

  const existing = await db
    .select({ userId: schema.member.userId })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(and(eq(schema.member.propertyId, propertyId), eq(schema.user.email, email)))
    .limit(1);
  if (existing.length > 0) return { ok: false, error: "Esa persona ya es miembro." };

  const expiresAt = new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const [invite] = await db
    .insert(schema.invitation)
    .values({ propertyId, email, role, invitedBy: user.id, expiresAt })
    .onConflictDoUpdate({
      target: [schema.invitation.propertyId, schema.invitation.email],
      set: { role, invitedBy: user.id, expiresAt },
    })
    .returning({ id: schema.invitation.id });
  const property = await db.query.property.findFirst({
    columns: { name: true },
    where: (p, { eq }) => eq(p.id, propertyId),
  });
  if (!invite || !property) throw new Error("No se pudo guardar la invitación.");

  try {
    await sendEmail({
      to: email,
      subject: `Te invitaron a ${property.name}`,
      template: InvitationEmail({
        inviterName: user.name,
        propertyName: property.name,
        roleLabel: ROLE_LABEL[role].toLowerCase(),
        url: new URL(routes.invitation(invite.id), env.BETTER_AUTH_URL).toString(),
      }),
    });
  } catch (error) {
    console.error(error);
    refresh();
    return {
      ok: false,
      error: "Guardamos la invitación, pero no pudimos mandar el mail. Probá reenviarla.",
    };
  }
  refresh();
  return { ok: true };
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
  const members = await db.query.member.findMany({
    where: (m, { eq }) => eq(m.propertyId, propertyId),
  });
  const target = members.find((m) => m.userId === userId);
  if (!target) return { ok: true };
  if (target.role === "owner" && members.filter((m) => m.role === "owner").length === 1) {
    return { ok: false, error: "La propiedad tiene que tener al menos un propietario." };
  }
  await db
    .delete(schema.member)
    .where(and(eq(schema.member.propertyId, propertyId), eq(schema.member.userId, userId)));
  refresh();
  return { ok: true };
}

/** Joins the signed-in user to the invited property. The email must match the invitation. */
export async function acceptInvitationAction(invitationId: string): Promise<FormResult> {
  const user = await getCurrentUser();
  const invite = await db.query.invitation.findFirst({
    where: (i, { eq }) => eq(i.id, uuid.parse(invitationId)),
    with: { property: { columns: { slug: true } } },
  });
  if (!invite || invite.expiresAt.getTime() <= Date.now()) {
    return { ok: false, error: "La invitación venció o ya no existe." };
  }
  if (invite.email !== user.email.toLowerCase()) throw new ForbiddenError();

  await db.transaction(async (tx) => {
    await tx
      .insert(schema.member)
      .values({ propertyId: invite.propertyId, userId: user.id, role: invite.role })
      .onConflictDoNothing();
    await tx.delete(schema.invitation).where(eq(schema.invitation.id, invite.id));
  });
  redirect(routes.calendar(invite.property.slug));
}

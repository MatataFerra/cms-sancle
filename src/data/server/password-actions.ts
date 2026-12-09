"use server";

import { randomBytes, randomUUID } from "node:crypto";

import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { auth } from "@/auth/auth";
import { getCurrentUser, getSession } from "@/auth/current-user";
import { sendEmail } from "@/auth/email";
import {
  credentialHash,
  findPasswordChange,
  hashCode,
  PASSWORD_CHANGE_TTL_MS,
  passwordChangeKey,
} from "@/auth/password-change";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { PasswordChangeEmail } from "@/emails/password-change-email";
import { env } from "@/env";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/domain/account";
import { routes } from "@/lib/routes";

export type PasswordChangeResult = { ok: true } | { ok: false; error: string };

const RESEND_AFTER_MS = 60 * 1000;
const MAX_FAILURES = 5;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

const requestSchema = z.object({
  current: z.string().min(1).max(MAX_PASSWORD),
  next: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
});

const failuresKey = (userId: string) => `password-change-failures:${userId}`;

/** Wrong current passwords in the last 15 minutes: guessing it is capped like signing in. */
async function failures(userId: string): Promise<number> {
  const row = await db.query.verification.findFirst({
    columns: { value: true, expiresAt: true },
    where: eq(schema.verification.identifier, failuresKey(userId)),
  });
  return row && row.expiresAt.getTime() > Date.now() ? Number(row.value) : 0;
}

async function recordFailure(userId: string, count: number) {
  const identifier = failuresKey(userId);
  await db.transaction(async (tx) => {
    await tx.delete(schema.verification).where(eq(schema.verification.identifier, identifier));
    await tx.insert(schema.verification).values({
      id: randomUUID(),
      identifier,
      value: String(count),
      expiresAt: new Date(Date.now() + FAILURE_WINDOW_MS),
    });
  });
}

/**
 * Step 1: checks the current password and emails a confirmation link. Nothing changes until
 * that link is opened by the same, signed-in user (see confirmPasswordChangeAction).
 */
export async function requestPasswordChangeAction(input: unknown): Promise<PasswordChangeResult> {
  const user = await getCurrentUser();
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: `La contraseña nueva tiene que tener entre ${String(MIN_PASSWORD)} y ${String(MAX_PASSWORD)} caracteres.`,
    };
  }
  const { current, next } = parsed.data;
  const stored = await credentialHash(user.id);
  if (!stored) return { ok: false, error: "Tu cuenta entra con Google y no tiene contraseña." };

  const failed = await failures(user.id);
  if (failed >= MAX_FAILURES) {
    return { ok: false, error: "Demasiados intentos. Probá de nuevo en 15 minutos." };
  }
  const context = await auth.$context;
  if (!(await context.password.verify({ hash: stored, password: current }))) {
    await recordFailure(user.id, failed + 1);
    return { ok: false, error: "La contraseña actual no es correcta." };
  }
  if (current === next) {
    return { ok: false, error: "La contraseña nueva tiene que ser distinta de la actual." };
  }

  const key = passwordChangeKey(user.id);
  const pending = await db.query.verification.findFirst({
    columns: { createdAt: true },
    where: eq(schema.verification.identifier, key),
  });
  if (pending && Date.now() - pending.createdAt.getTime() < RESEND_AFTER_MS) {
    return {
      ok: false,
      error: "Te mandamos un mail hace un momento. Esperá un minuto para pedir otro.",
    };
  }

  const code = randomBytes(32).toString("base64url");
  const value = JSON.stringify({
    codeHash: hashCode(code),
    passwordHash: await context.password.hash(next),
  });
  await db.transaction(async (tx) => {
    await tx.delete(schema.verification).where(eq(schema.verification.identifier, key));
    await tx
      .delete(schema.verification)
      .where(eq(schema.verification.identifier, failuresKey(user.id)));
    await tx.insert(schema.verification).values({
      id: randomUUID(),
      identifier: key,
      value,
      expiresAt: new Date(Date.now() + PASSWORD_CHANGE_TTL_MS),
    });
  });
  await sendEmail({
    to: user.email,
    subject: "Confirmá el cambio de contraseña",
    template: PasswordChangeEmail({
      name: user.name,
      url: new URL(routes.confirmPasswordChange(code), env.BETTER_AUTH_URL).toString(),
    }),
  });
  return { ok: true };
}

/**
 * Step 2, from the emailed link while signed in as the same user: applies the new password
 * and signs out every other session. The link works once.
 */
export async function confirmPasswordChangeAction(code: string): Promise<PasswordChangeResult> {
  const user = await getCurrentUser();
  const pending = await findPasswordChange(user.id, code);
  if (!pending) {
    return {
      ok: false,
      error: "El enlace venció o ya se usó. Pedí el cambio de nuevo desde tu cuenta.",
    };
  }
  const thisSession = (await getSession())?.session.token ?? "";
  await db.transaction(async (tx) => {
    await tx
      .update(schema.account)
      .set({ password: pending.passwordHash })
      .where(and(eq(schema.account.userId, user.id), eq(schema.account.providerId, "credential")));
    await tx
      .delete(schema.verification)
      .where(eq(schema.verification.identifier, passwordChangeKey(user.id)));
    await tx
      .delete(schema.session)
      .where(and(eq(schema.session.userId, user.id), ne(schema.session.token, thisSession)));
  });
  return { ok: true };
}

/** "No fui yo": drops the pending change so its link stops working. */
export async function cancelPasswordChangeAction(): Promise<void> {
  const user = await getCurrentUser();
  await db
    .delete(schema.verification)
    .where(eq(schema.verification.identifier, passwordChangeKey(user.id)));
}

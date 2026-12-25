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
  hasLogin,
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

import { consumeQuota, DAY, MINUTE } from "./quota";

export type PasswordChangeResult = { ok: true } | { ok: false; error: string };

/** Current-password checks per user: guessing it is capped like signing in. */
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * MINUTE;

const requestSchema = z.object({
  current: z.string().min(1).max(MAX_PASSWORD),
  next: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
});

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

  // Counted before checking, in one atomic step, so parallel requests can't each get a guess.
  if (!(await consumeQuota(`password-check:${user.id}`, MAX_ATTEMPTS, ATTEMPT_WINDOW_MS))) {
    return { ok: false, error: "Demasiados intentos. Probá de nuevo en 15 minutos." };
  }
  const context = await auth.$context;
  if (!(await context.password.verify({ hash: stored, password: current }))) {
    return { ok: false, error: "La contraseña actual no es correcta." };
  }
  if (current === next) {
    return { ok: false, error: "La contraseña nueva tiene que ser distinta de la actual." };
  }

  const key = passwordChangeKey(user.id);
  if (!(await consumeQuota(`password-change-mail:${user.id}`, 1, MINUTE))) {
    return {
      ok: false,
      error: "Te mandamos un mail hace un momento. Esperá un minuto para pedir otro.",
    };
  }

  // Its own daily cap: this mail shares a budget with everyone's password resets.
  if (!(await consumeQuota(`password-change-mail-day:${user.id}`, 5, DAY))) {
    return { ok: false, error: "Pediste varios cambios hoy. Probá de nuevo mañana." };
  }

  const code = randomBytes(32).toString("base64url");
  const value = JSON.stringify({
    codeHash: hashCode(code),
    passwordHash: await context.password.hash(next),
  });
  await db.transaction(async (tx) => {
    await tx.delete(schema.verification).where(eq(schema.verification.identifier, key));
    await tx.insert(schema.verification).values({
      id: randomUUID(),
      identifier: key,
      value,
      expiresAt: new Date(Date.now() + PASSWORD_CHANGE_TTL_MS),
    });
  });
  await sendEmail({
    budget: "account",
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

/**
 * A new account's first password, right after confirming the email (which signs you in and
 * leaves the account with no way to sign in again). An account that already has one can't use
 * this: the session alone would be enough to leave a lasting password on it. With a password,
 * it's changed through requestPasswordChangeAction; with only Google, one is added through the
 * emailed reset link.
 */
export async function choosePasswordAction(input: unknown): Promise<PasswordChangeResult> {
  const user = await getCurrentUser();
  const parsed = z.string().min(MIN_PASSWORD).max(MAX_PASSWORD).safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: `La contraseña tiene que tener entre ${String(MIN_PASSWORD)} y ${String(MAX_PASSWORD)} caracteres.`,
    };
  }
  if (await credentialHash(user.id)) {
    return { ok: false, error: "Tu cuenta ya tiene contraseña. Cambiala desde tu cuenta." };
  }
  if (await hasLogin(user.id)) {
    return {
      ok: false,
      error:
        "Tu cuenta entra con Google. Para sumar una contraseña, usá “¿Olvidaste la contraseña?” en la pantalla de ingreso.",
    };
  }
  const context = await auth.$context;
  const password = await context.password.hash(parsed.data);
  await db
    .insert(schema.account)
    .values({
      id: randomUUID(),
      accountId: user.id,
      providerId: "credential",
      userId: user.id,
      password,
    })
    .onConflictDoNothing();
  return { ok: true };
}

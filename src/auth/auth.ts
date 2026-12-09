import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { and, eq, gt, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/domain/account";
import { isThrowawayEmail, THROWAWAY_EMAIL_MESSAGE } from "@/domain/email";
import { MAX_NAME_LENGTH } from "@/domain/vocabulary";
import * as schema from "@/db/schema";
import { ResetPasswordEmail } from "@/emails/reset-password-email";
import { VerifyEmail } from "@/emails/verify-email";
import { env } from "@/env";

import { sendEmail } from "./email";
import { INVITATION_HEADER } from "./invitation-proof";

/** Sign-up is closed: only allowlisted emails, or emails with a live invitation. */
export async function canSignUp(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (env.AUTH_ALLOWED_EMAILS.includes(normalized)) return true;
  const invite = await db.query.invitation.findFirst({
    columns: { id: true },
    where: and(
      eq(schema.invitation.email, normalized),
      gt(schema.invitation.expiresAt, new Date()),
    ),
  });
  return invite !== undefined;
}

/** A person's name as shown to others: one line, no control characters, bounded length. */
function cleanName(name: string): string {
  return (
    name
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_NAME_LENGTH) || "Sin nombre"
  );
}

/** Whether `batchId` (the id in the invitation link) is a live invitation addressed to `email`. */
async function holdsInvitation(email: string, batchId: string | null | undefined) {
  if (!batchId || !z.uuid().safeParse(batchId).success) return false;
  const invite = await db.query.invitation.findFirst({
    columns: { id: true },
    where: and(
      eq(schema.invitation.batchId, batchId),
      eq(schema.invitation.email, email),
      gt(schema.invitation.expiresAt, new Date()),
    ),
  });
  return invite !== undefined;
}

/**
 * Joins a user to every live invitation for their email. Signing in with that email, once
 * verified (the confirmation link, or Google), is the proof the invitation asks for, so the
 * invitee doesn't have to find an extra "Aceptar" button after confirming.
 */
export async function acceptPendingInvitations(userId: string) {
  const user = await db.query.user.findFirst({
    columns: { email: true, emailVerified: true },
    where: eq(schema.user.id, userId),
  });
  if (!user?.emailVerified) return;
  await db.transaction(async (tx) => {
    const live = await tx
      .select()
      .from(schema.invitation)
      .where(
        and(
          eq(schema.invitation.email, user.email.toLowerCase()),
          gt(schema.invitation.expiresAt, new Date()),
        ),
      )
      .for("update");
    if (live.length === 0) return;
    await tx
      .insert(schema.member)
      .values(live.map((i) => ({ propertyId: i.propertyId, userId, role: i.role })))
      .onConflictDoNothing();
    await tx.delete(schema.invitation).where(
      inArray(
        schema.invitation.id,
        live.map((i) => i.id),
      ),
    );
  });
}

const google =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
    : undefined;

export const isGoogleEnabled = google !== undefined;

export const auth = betterAuth({
  appName: "Sancle",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      rateLimit: schema.rateLimit,
    },
  }),
  // Changing the password goes through our own flow (current password + emailed confirmation,
  // src/data/server/password-actions.ts); the email can't be changed at all.
  disabledPaths: ["/change-password", "/change-email"],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD,
    maxPasswordLength: MAX_PASSWORD,
    // Proves the mailbox is theirs, so nobody can claim an allowlisted or invited email first.
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Restablecer tu contraseña",
        template: ResetPasswordEmail({ name: user.name, url }),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Confirmá tu email",
        template: VerifyEmail({ name: user.name, url }),
      });
    },
  },
  socialProviders: google
    ? // A Google account whose email Google hasn't verified gets no session.
      { google: { ...google, prompt: "select_account", requireEmailVerification: true } }
    : {},
  account: {
    // A Google login joins the existing account with the same email only when both sides have
    // verified it. Google isn't a "trusted provider", so its email_verified claim is checked.
    accountLinking: { enabled: true, requireLocalEmailVerified: true },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: {
    enabled: true,
    // In memory, each serverless instance would count on its own; the table is shared.
    storage: "database",
    window: 60,
    max: 30,
    // Endpoints that send email or check a password get tighter limits per IP.
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Every sign-in (including the one right after confirming the email) picks up the
        // invitations waiting for that address. A failure here must not block signing in.
        after: async (session) => {
          await acceptPendingInvitations(session.userId).catch((error: unknown) => {
            console.error("Couldn't accept pending invitations", error);
          });
        },
      },
    },
    user: {
      create: {
        before: async (user, context) => {
          // Covers Google too. Someone the owner allowlisted by hand is let through anyway.
          const email = user.email.trim().toLowerCase();
          const allowlisted = env.AUTH_ALLOWED_EMAILS.includes(email);
          if (!allowlisted && isThrowawayEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: THROWAWAY_EMAIL_MESSAGE });
          }
          const notEnabled = new APIError("FORBIDDEN", {
            message: "Este email no está habilitado. Pedile una invitación al propietario.",
          });
          if (!(await canSignUp(email))) throw notEnabled;
          // A password sign-up must come from the invitation link. Knowing an invitee's address
          // isn't enough: whoever registered it first would keep their password after the
          // invitee confirms the email, and could sign in as them (pre-account takeover).
          if (
            context?.path === "/sign-up/email" &&
            !allowlisted &&
            !(await holdsInvitation(email, context.headers?.get(INVITATION_HEADER)))
          ) {
            throw notEnabled;
          }
          return { data: { ...user, email, name: cleanName(user.name) } };
        },
      },
      update: {
        // /api/auth/update-user takes any name; it's shown to co-members and in invitation emails.
        before: (data) => {
          if (typeof data.name !== "string") return Promise.resolve({ data });
          return Promise.resolve({ data: { ...data, name: cleanName(data.name) } });
        },
      },
    },
  },
  plugins: [nextCookies()], // must stay last
});

export type Session = typeof auth.$Infer.Session;

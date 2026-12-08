import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { and, eq, gt, inArray } from "drizzle-orm";

import { db } from "@/db/client";
import { isThrowawayEmail, THROWAWAY_EMAIL_MESSAGE } from "@/domain/email";
import * as schema from "@/db/schema";
import { ResetPasswordEmail } from "@/emails/reset-password-email";
import { VerifyEmail } from "@/emails/verify-email";
import { env } from "@/env";

import { sendEmail } from "./email";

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
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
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
  socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
  account: {
    // A Google login with the same verified email joins the existing account.
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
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
        before: async (user) => {
          // Covers Google too. Someone the owner allowlisted by hand is let through anyway.
          const allowlisted = env.AUTH_ALLOWED_EMAILS.includes(user.email.trim().toLowerCase());
          if (!allowlisted && isThrowawayEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: THROWAWAY_EMAIL_MESSAGE });
          }
          if (!(await canSignUp(user.email))) {
            throw new APIError("FORBIDDEN", {
              message: "Este email no está habilitado. Pedile una invitación al propietario.",
            });
          }
          return { data: { ...user, email: user.email.toLowerCase() } };
        },
      },
    },
  },
  plugins: [nextCookies()], // must stay last
});

export type Session = typeof auth.$Infer.Session;

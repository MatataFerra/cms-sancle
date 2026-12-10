import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { randomUUID } from "node:crypto";

import { and, eq, gt, inArray, ne } from "drizzle-orm";

import { consumeQuotas, DAY, HOUR } from "@/data/server/quota";
import { db } from "@/db/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/domain/account";
import { isThrowawayEmail, THROWAWAY_EMAIL_MESSAGE } from "@/domain/email";
import { MAX_NAME_LENGTH } from "@/domain/vocabulary";
import * as schema from "@/db/schema";
import { ExistingAccountEmail } from "@/emails/existing-account-email";
import { ResetPasswordEmail } from "@/emails/reset-password-email";
import { VerifyEmail } from "@/emails/verify-email";
import { env } from "@/env";
import { routes } from "@/lib/routes";

import { sendEmail } from "./email";
import { INVITATION_HEADER } from "./invitation-proof";
import { hashSignupKey } from "./signup-key";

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

/** Whether `key` is the sign-up key of a live invitation emailed to `email`. */
async function holdsInvitation(email: string, key: string | null | undefined) {
  if (!key || key.length > 100) return false;
  const invite = await db.query.invitation.findFirst({
    columns: { id: true },
    where: and(
      eq(schema.invitation.signupKeyHash, hashSignupKey(key)),
      eq(schema.invitation.email, email),
      gt(schema.invitation.expiresAt, new Date()),
    ),
  });
  return invite !== undefined;
}

/**
 * An allowlisted email may sign up with a password without an invitation, so nothing proves
 * the person who chose that password reads the mailbox. This marker makes the confirmation
 * link discard that password (see `beforeEmailVerification`).
 */
const unprovenSignupKey = (email: string) => `unproven-signup:${email}`;

/**
 * Runs when the confirmation link is opened, before the email counts as verified. Whatever was
 * attached to the account before the mailbox was proven can't be trusted to belong to its
 * owner (pre-account takeover): a Google identity whose email Google hadn't verified, or a
 * password chosen without proof of the mailbox. Both go, along with any session; the owner
 * then sets a password with "Olvidé mi contraseña" or signs in with Google.
 */
async function discardUnprovenAccess(user: { id: string; email: string }) {
  const marker = unprovenSignupKey(user.email.toLowerCase());
  await db.transaction(async (tx) => {
    const unproven = await tx
      .delete(schema.verification)
      .where(eq(schema.verification.identifier, marker))
      .returning({ id: schema.verification.id });
    await tx
      .delete(schema.account)
      .where(
        unproven.length > 0
          ? eq(schema.account.userId, user.id)
          : and(eq(schema.account.userId, user.id), ne(schema.account.providerId, "credential")),
      );
    await tx.delete(schema.session).where(eq(schema.session.userId, user.id));
  });
}

/**
 * Emails anyone can trigger without signing in (reset, confirmation) are capped per recipient,
 * on top of better-auth's per-IP limit, so rotating IPs can't flood an inbox or drain the
 * Resend quota. Over the cap the email is skipped silently: the response stays the same.
 */
async function withinAuthMailQuota(email: string) {
  const to = email.toLowerCase();
  return consumeQuotas([
    { key: `auth-mail:${to}`, max: 3, windowMs: HOUR },
    { key: `auth-mail-day:${to}`, max: 6, windowMs: DAY },
  ]);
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
  // /verify-password would be a password oracle outside the change flow's attempt limit, and
  // /unlink-account could drop the password without it; the app uses neither.
  disabledPaths: ["/change-password", "/change-email", "/verify-password", "/unlink-account"],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD,
    maxPasswordLength: MAX_PASSWORD,
    // Proves the mailbox is theirs, so nobody can claim an allowlisted or invited email first.
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    // Signing up with an email that already has an account answers "te llega un mail" like any
    // other sign-up (it mustn't reveal which emails exist), so the mail has to actually come:
    // a new confirmation link if it was never confirmed, or a note that the account exists.
    onExistingUserSignUp: async ({ user }) => {
      if (!user.emailVerified) {
        await auth.api.sendVerificationEmail({ body: { email: user.email } });
        return;
      }
      if (!(await withinAuthMailQuota(user.email))) return;
      await sendEmail({
        to: user.email,
        subject: "Ya tenés una cuenta",
        template: ExistingAccountEmail({
          name: user.name,
          url: new URL(routes.signIn(), env.BETTER_AUTH_URL).toString(),
        }),
      });
    },
    sendResetPassword: async ({ user, url }) => {
      if (!(await withinAuthMailQuota(user.email))) return;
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
    beforeEmailVerification: discardUnprovenAccess,
    sendVerificationEmail: async ({ user, url }) => {
      if (!(await withinAuthMailQuota(user.email))) return;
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
    // No cookie cache: a session revoked in the database (sign-out, password reset or change,
    // deactivation) must stop working on the next request, not up to 5 minutes later.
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
          // A password sign-up must come from the emailed invitation link: its key reaches only
          // the invitee's mailbox (the inviter sees just the batch id). Otherwise whoever
          // registered the address first would keep their password after the invitee confirms
          // it, and could sign in as them (pre-account takeover).
          if (context?.path === "/sign-up/email") {
            const proven = await holdsInvitation(email, context.headers?.get(INVITATION_HEADER));
            if (!proven && !allowlisted) throw notEnabled;
            await db
              .delete(schema.verification)
              .where(eq(schema.verification.identifier, unprovenSignupKey(email)));
            if (!proven) {
              await db.insert(schema.verification).values({
                id: randomUUID(),
                identifier: unprovenSignupKey(email),
                value: "1",
                expiresAt: new Date(Date.now() + 2 * DAY),
              });
            }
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

import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { and, eq, gt, inArray } from "drizzle-orm";

import { consumeQuotas, DAY, HOUR } from "@/data/server/quota";
import { db } from "@/db/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/domain/account";
import { BOT_CHECKED_ENDPOINTS } from "@/domain/bot-check";
import { isThrowawayEmail, THROWAWAY_EMAIL_MESSAGE } from "@/domain/email";
import { resetMailBudget } from "@/domain/mail-budget";
import { MAX_NAME_LENGTH } from "@/domain/vocabulary";
import * as schema from "@/db/schema";
import { ExistingAccountEmail } from "@/emails/existing-account-email";
import { ResetPasswordEmail } from "@/emails/reset-password-email";
import { VerifyEmail } from "@/emails/verify-email";
import { env } from "@/env";
import { routes } from "@/lib/routes";

import { allowRequest, checkBot } from "./bot-check";
import { sendEmail } from "./email";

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

/**
 * Runs when the confirmation link is opened, before the email counts as verified. Sign-up is
 * open, so anyone can register any address: nothing attached to the account before the mailbox
 * was proven can be trusted to belong to its owner (pre-account takeover). The sign-up password
 * (the form sends a throwaway one), a Google identity whose email Google hadn't verified and any
 * session all go; the owner then chooses a password (routes.choosePassword) or uses Google.
 */
async function discardUnprovenAccess(user: { id: string }) {
  await db.transaction(async (tx) => {
    await tx.delete(schema.account).where(eq(schema.account.userId, user.id));
    await tx.delete(schema.session).where(eq(schema.session.userId, user.id));
  });
}

/**
 * Emails anyone can trigger without signing in (reset, confirmation) are capped per recipient,
 * on top of better-auth's per-IP limit, so rotating IPs can't flood an inbox. Sign-up and
 * reset count apart: registering someone's address over and over can't use up their resets.
 * Over the cap the email is skipped silently: the response stays the same. The reset cap is
 * higher, so blocking someone's resets takes hours, yet one address can't use up the daily
 * budget all accounts share (domain/mail-budget.ts).
 */
async function withinAuthMailQuota(kind: "sign-up" | "reset", email: string) {
  const to = email.toLowerCase();
  return consumeQuotas([
    { key: `auth-mail:${kind}:${to}`, max: 3, windowMs: HOUR },
    { key: `auth-mail-day:${kind}:${to}`, max: kind === "reset" ? 12 : 6, windowMs: DAY },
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
  // /unlink-account could drop the password without it; the app uses neither. /verify-email
  // signs in on a plain GET, so a stranger's link would switch accounts silently: confirming
  // goes through the button in routes.confirmEmail (src/data/server/confirm-email-actions.ts).
  // /send-verification-email would send mail without the bot check; only the server uses it.
  disabledPaths: [
    "/change-password",
    "/change-email",
    "/verify-password",
    "/unlink-account",
    "/verify-email",
    "/send-verification-email",
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD,
    maxPasswordLength: MAX_PASSWORD,
    // No account works until its mailbox is confirmed; confirming discards anything set before
    // (discardUnprovenAccess), so registering someone else's address first gains nothing.
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    // Signing up with an email that already has an account answers "te llega un mail" like any
    // other sign-up (it mustn't reveal which emails exist), so the mail has to actually come:
    // a new confirmation link if it was never confirmed, or a note that the account exists.
    onExistingUserSignUp: async ({ user }) => {
      if (!user.emailVerified) {
        await auth.api.sendVerificationEmail({
          body: { email: user.email, callbackURL: routes.choosePassword() },
        });
        return;
      }
      if (!(await withinAuthMailQuota("sign-up", user.email))) return;
      await sendEmail({
        budget: "open",
        to: user.email,
        subject: "Ya tenés una cuenta",
        template: ExistingAccountEmail({
          name: user.name,
          url: new URL(routes.signIn(), env.BETTER_AUTH_URL).toString(),
        }),
      });
    },
    sendResetPassword: async ({ user, url }) => {
      if (!(await withinAuthMailQuota("reset", user.email))) return;
      await sendEmail({
        budget: resetMailBudget(user),
        to: user.email,
        subject: "Restablecer tu contraseña",
        template: ResetPasswordEmail({ name: user.name, url }),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    // Signing in isn't bot-checked, and nobody knows the password of an unconfirmed account (the
    // sign-up form sends a random one). Signing up again sends a new link.
    sendOnSignIn: false,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    beforeEmailVerification: discardUnprovenAccess,
    sendVerificationEmail: async ({ user, url, token }) => {
      if (!(await withinAuthMailQuota("sign-up", user.email))) return;
      // Our screen instead of better-auth's own link, keeping where to go next ("/" is its default).
      const callback = new URL(url).searchParams.get("callbackURL");
      const next = callback && callback !== "/" ? callback : routes.choosePassword();
      await sendEmail({
        budget: "open",
        to: user.email,
        subject: "Confirmá tu email",
        template: VerifyEmail({
          name: user.name,
          url: new URL(routes.confirmEmail(token, next), env.BETTER_AUTH_URL).toString(),
        }),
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
        before: (user) => {
          // Sign-up is open to anyone with a real mailbox (confirmed before the account is
          // usable). Covers Google too. Someone allowlisted by hand skips the disposable check.
          const email = user.email.trim().toLowerCase();
          const allowlisted = env.AUTH_ALLOWED_EMAILS.includes(email);
          if (!allowlisted && isThrowawayEmail(user.email)) {
            throw new APIError("FORBIDDEN", { message: THROWAWAY_EMAIL_MESSAGE });
          }
          return Promise.resolve({ data: { ...user, email, name: cleanName(user.name) } });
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
  plugins: [
    captcha({
      provider: "vercel-botid",
      endpoints: BOT_CHECKED_ENDPOINTS,
      checkBotId: checkBot,
      validateRequest: allowRequest,
    }),
    nextCookies(), // must stay last
  ],
});

export type Session = typeof auth.$Infer.Session;

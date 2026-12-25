/**
 * Emails sent per day, across the whole app. The Resend plan allows 3,000 a month (~100 a
 * day). Each budget has its own counter, so what strangers or a busy inviter trigger can never
 * use up the mail someone needs to get back into their account.
 */
export const DAILY_MAIL_BUDGET = {
  /** What anyone can trigger with any address: sign-up, and resets of unconfirmed accounts. */
  open: 40,
  invitation: 25,
  /** Resets and password changes of confirmed accounts. */
  account: 25,
} as const;

export type MailBudget = keyof typeof DAILY_MAIL_BUDGET;

/** An account that never confirmed its email costs nothing to create, so it's a stranger's. */
export function resetMailBudget(user: { emailVerified: boolean }): MailBudget {
  return user.emailVerified ? "account" : "open";
}

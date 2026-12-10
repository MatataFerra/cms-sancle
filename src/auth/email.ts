import "server-only";

import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";

import { consumeQuota, DAY } from "@/data/server/quota";
import { env } from "@/env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/**
 * Emails sent per day across the whole app. The Resend plan allows 3,000 a month (~100 a day):
 * capping each day keeps a burst of abuse from using up the month for everyone.
 */
const DAILY_EMAILS = 90;

/** Sends a React Email template. Without a Resend key (development) it logs the email. */
export async function sendEmail({
  to,
  subject,
  template,
}: {
  to: string;
  subject: string;
  template: ReactElement;
}) {
  if (!resend) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set.");
    const text = await render(template, { plainText: true });
    console.info(
      `\n📧 Email (not sent: no RESEND_API_KEY)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`,
    );
    return;
  }
  if (!(await consumeQuota("mail:all", DAILY_EMAILS, DAY))) {
    throw new Error("Daily email limit reached; not sending.");
  }
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    react: template,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

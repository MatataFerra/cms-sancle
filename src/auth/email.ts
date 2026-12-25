import "server-only";

import { render } from "@react-email/render";
import type { ReactElement } from "react";
import { Resend } from "resend";

import { consumeQuota, DAY } from "@/data/server/quota";
import { DAILY_MAIL_BUDGET, type MailBudget } from "@/domain/mail-budget";
import { env } from "@/env";
import { LEGAL } from "@/lib/legal";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/**
 * Sends a React Email template, charged to one of the app's daily budgets. Without a Resend
 * key (development) it logs the email.
 */
export async function sendEmail({
  to,
  subject,
  template,
  budget,
}: {
  to: string;
  subject: string;
  template: ReactElement;
  budget: MailBudget;
}) {
  if (!resend) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set.");
    const text = await render(template, { plainText: true });
    console.info(
      `\n📧 Email (not sent: no RESEND_API_KEY)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`,
    );
    return;
  }
  if (!(await consumeQuota(`mail:${budget}`, DAILY_MAIL_BUDGET[budget], DAY))) {
    throw new Error(`Daily email limit reached (${budget}); not sending.`);
  }
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    // The sender address (avisos@) receives nothing; this one is forwarded to a person.
    replyTo: LEGAL.email,
    to,
    subject,
    react: template,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

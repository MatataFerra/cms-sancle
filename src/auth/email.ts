import "server-only";

import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";

import { env } from "@/env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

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
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    react: template,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

import { render } from "@react-email/render";
import { describe, expect, it, vi } from "vitest";

import { LEGAL } from "@/lib/legal";

vi.mock("@/env", () => ({ env: { BETTER_AUTH_URL: "https://sancle.test" } }));

const { ExistingAccountEmail } = await import("../existing-account-email");
const { InvitationEmail } = await import("../invitation-email");
const { PasswordChangeEmail } = await import("../password-change-email");
const { ResetPasswordEmail } = await import("../reset-password-email");
const { VerifyEmail } = await import("../verify-email");

const person = { name: "Ana", url: "https://sancle.test/enlace" };
const emails = {
  existing: ExistingAccountEmail(person),
  invitation: InvitationEmail({
    inviterName: "Leo",
    propertyName: "Dúplex",
    roleLabel: "administrador",
    url: person.url,
  }),
  passwordChange: PasswordChangeEmail(person),
  reset: ResetPasswordEmail(person),
  verify: VerifyEmail(person),
};

describe("emails", () => {
  it.each(Object.entries(emails))(
    "%s says who writes, why, and how to answer",
    async (_, email) => {
      const text = await render(email, { plainText: true });
      expect(text).toContain(person.url);
      expect(text).toContain("Recibís este mail porque");
      expect(text).toContain("alquileres temporarios: sancle.test");
      expect(text).toContain(LEGAL.email);
    },
  );
});

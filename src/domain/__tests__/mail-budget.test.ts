import { describe, expect, it } from "vitest";

import { DAILY_MAIL_BUDGET, resetMailBudget } from "../mail-budget";

describe("mail budget", () => {
  it("fits the Resend plan (3,000 a month)", () => {
    const daily = Object.values(DAILY_MAIL_BUDGET).reduce((sum, max) => sum + max, 0);
    expect(daily * 31).toBeLessThanOrEqual(3000);
  });

  it("charges resets of unconfirmed accounts to what strangers can trigger", () => {
    expect(resetMailBudget({ emailVerified: false })).toBe("open");
    expect(resetMailBudget({ emailVerified: true })).toBe("account");
  });
});

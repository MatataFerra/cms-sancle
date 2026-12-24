import { describe, expect, it } from "vitest";

import { ACTIONS, can } from "../permissions";

describe("can", () => {
  it("lets owners do everything", () => {
    for (const action of ACTIONS) expect(can("owner", action)).toBe(true);
  });

  it("lets admins operate the property day to day", () => {
    for (const action of [
      "booking:create",
      "booking:update",
      "contact:update",
      "document:upload",
      "document:delete",
      "expense:create",
      "expense:update",
      "event:create",
      "event:update",
    ] as const) {
      expect(can("admin", action)).toBe(true);
    }
  });

  it("hides monthly finances and destructive or admin actions from admins", () => {
    for (const action of [
      "finance:view",
      "booking:delete",
      "expense:delete",
      "event:delete",
      "member:manage",
      "property:update",
      "property:delete",
    ] as const) {
      expect(can("admin", action)).toBe(false);
    }
  });
});

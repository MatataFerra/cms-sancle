import { describe, expect, it } from "vitest";

import { safeNextPath } from "../routes";

describe("safeNextPath", () => {
  it("keeps same-site paths with their query", () => {
    expect(safeNextPath("/propiedades/duplex/calendario?mes=2027-01")).toBe(
      "/propiedades/duplex/calendario?mes=2027-01",
    );
  });

  it.each([
    null,
    undefined,
    "",
    "propiedades",
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "/\t/evil.com",
    // Dot segments that normalize into a protocol-relative "//evil.com".
    "/.//evil.com",
    "/..//evil.com",
    "/a/..//evil.com",
    "/%2e//evil.com",
    "/./\\evil.com",
    "/x/../\\/evil.com",
  ])("falls back to /propiedades for %j", (value) => {
    expect(safeNextPath(value)).toBe("/propiedades");
  });
});

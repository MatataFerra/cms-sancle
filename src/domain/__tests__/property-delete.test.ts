import { describe, expect, it } from "vitest";

import { confirmsPropertyName } from "../property-delete";

describe("confirmsPropertyName", () => {
  it("accepts the exact name", () => {
    expect(confirmsPropertyName("Dúplex San Clemente", "Dúplex San Clemente")).toBe(true);
  });

  it("ignores case and extra spaces", () => {
    expect(confirmsPropertyName("  dúplex   san clemente ", "Dúplex San Clemente")).toBe(true);
  });

  it("rejects a different or partial name", () => {
    expect(confirmsPropertyName("Dúplex", "Dúplex San Clemente")).toBe(false);
    expect(confirmsPropertyName("Duplex San Clemente", "Dúplex San Clemente")).toBe(false);
  });

  it("rejects an empty answer", () => {
    expect(confirmsPropertyName("   ", "   ")).toBe(false);
  });
});

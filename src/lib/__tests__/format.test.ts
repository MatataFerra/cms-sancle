import { describe, expect, it } from "vitest";

import { formatInteger, formatMoney } from "../format";

describe("formatMoney", () => {
  it("formats integer pesos with es-AR separators and no decimals", () => {
    expect(formatMoney(2136000).replace(/\s/g, " ")).toBe("$ 2.136.000");
  });
});

describe("formatInteger", () => {
  it("uses dots as thousands separators", () => {
    expect(formatInteger(720000)).toBe("720.000");
  });
});

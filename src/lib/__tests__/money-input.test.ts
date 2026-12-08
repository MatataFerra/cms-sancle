import { describe, expect, it } from "vitest";

import { caretAfterDigits, digitsBefore, groupThousands, moneyDigits } from "../money-input";

describe("money input formatting", () => {
  it("groups thousands with dots", () => {
    expect(groupThousands("")).toBe("");
    expect(groupThousands("999")).toBe("999");
    expect(groupThousands("10000")).toBe("10.000");
    expect(groupThousands("100000")).toBe("100.000");
    expect(groupThousands("1234567")).toBe("1.234.567");
  });

  it("keeps digits only, without leading zeros, capped in length", () => {
    expect(moneyDigits("$ 1.500")).toBe("1500");
    expect(moneyDigits("007")).toBe("7");
    expect(moneyDigits("0")).toBe("0");
    expect(moneyDigits("1500,50")).toBe("150050");
    expect(moneyDigits("9".repeat(20))).toHaveLength(12);
  });

  it("keeps the caret after the same digit when dots appear", () => {
    // Typing the 4th digit at the end: "100" + "0" → "1.000", caret at the end.
    const typed = "1000";
    const formatted = groupThousands(moneyDigits(typed));
    expect(caretAfterDigits(formatted, digitsBefore(typed, 4))).toBe(5);
    // Caret after the "1" in "10.000" stays after the "1" in "110.000" once a 1 is inserted.
    expect(caretAfterDigits("110.000", digitsBefore("110.000", 2))).toBe(2);
    expect(caretAfterDigits("1.000", 0)).toBe(0);
  });
});

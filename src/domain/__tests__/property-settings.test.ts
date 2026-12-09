import { describe, expect, it } from "vitest";

import { formatHours, isClockTime, turnoverGapHours } from "../property-settings";

describe("isClockTime", () => {
  it("accepts 24 h HH:MM", () => {
    expect(isClockTime("00:00")).toBe(true);
    expect(isClockTime("15:30")).toBe(true);
    expect(isClockTime("23:59")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isClockTime("24:00")).toBe(false);
    expect(isClockTime("9:00")).toBe(false);
    expect(isClockTime("10:60")).toBe(false);
    expect(isClockTime("")).toBe(false);
  });
});

describe("turnoverGapHours", () => {
  it("is the time between check-out and check-in", () => {
    expect(turnoverGapHours("10:00", "15:00")).toBe(5);
    expect(turnoverGapHours("11:00", "13:30")).toBe(2.5);
  });

  it("is zero or negative when there's no gap", () => {
    expect(turnoverGapHours("12:00", "12:00")).toBe(0);
    expect(turnoverGapHours("14:00", "13:00")).toBe(-1);
  });
});

describe("formatHours", () => {
  it("writes hours in Spanish", () => {
    expect(formatHours(5)).toBe("5 horas");
    expect(formatHours(1)).toBe("1 hora");
    expect(formatHours(2.5)).toBe("2,5 horas");
  });
});

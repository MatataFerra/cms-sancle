import { describe, expect, it } from "vitest";

import { plainDateSchema } from "../date-schemas";
import {
  addDays,
  daysBetween,
  formatYearMonth,
  fromEpochDay,
  monthBounds,
  parseYearMonth,
  shiftYearMonth,
  toEpochDay,
  todayInArgentina,
  type YearMonth,
} from "../dates";

describe("todayInArgentina", () => {
  it("keeps the Argentine date after 21:00 local, when UTC has already rolled over", () => {
    // 2026-12-08 01:30 UTC === 2026-12-07 22:30 in Buenos Aires (UTC-3)
    expect(todayInArgentina(new Date("2026-12-08T01:30:00Z"))).toBe("2026-12-07");
  });

  it("returns the next day after midnight in Argentina", () => {
    expect(todayInArgentina(new Date("2026-12-08T03:00:00Z"))).toBe("2026-12-08");
  });
});

describe("plainDateSchema", () => {
  it("accepts real dates", () => {
    expect(plainDateSchema.safeParse("2027-02-28").success).toBe(true);
  });

  it("rejects impossible dates and other formats", () => {
    expect(plainDateSchema.safeParse("2027-02-30").success).toBe(false);
    expect(plainDateSchema.safeParse("7/12/2026").success).toBe(false);
  });

  it("only takes years from 2000 to 2100", () => {
    const accepts = (value: string) => plainDateSchema.safeParse(value).success;
    expect(["2000-01-01", "2100-12-31"].map(accepts)).toEqual([true, true]);
    expect(["0026-12-25", "1999-12-31", "2101-01-01", "9999-12-31"].map(accepts)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("year-month helpers", () => {
  it("parses valid ?mes= values and rejects the rest", () => {
    expect(parseYearMonth("2027-01")).toBe("2027-01");
    expect(parseYearMonth("2027-13")).toBeNull();
    expect(parseYearMonth(null)).toBeNull();
  });

  it("shifts across year boundaries", () => {
    expect(shiftYearMonth("2026-12" as YearMonth, 1)).toBe("2027-01");
    expect(shiftYearMonth("2027-01" as YearMonth, -1)).toBe("2026-12");
  });

  it("formats in Spanish", () => {
    expect(formatYearMonth("2026-12" as YearMonth)).toBe("diciembre 2026");
  });
});

describe("plain date arithmetic", () => {
  const d = (value: string) => plainDateSchema.parse(value);

  it("counts days across month and year boundaries", () => {
    expect(daysBetween(d("2026-12-26"), d("2027-01-02"))).toBe(7);
  });

  it("adds days without time-zone drift", () => {
    expect(addDays(d("2027-02-28"), 1)).toBe("2027-03-01");
    expect(fromEpochDay(toEpochDay(d("2027-01-31")))).toBe("2027-01-31");
  });

  it("gives half-open month bounds", () => {
    expect(monthBounds("2027-02" as YearMonth)).toEqual({
      start: "2027-02-01",
      end: "2027-03-01",
      days: 28,
    });
  });
});

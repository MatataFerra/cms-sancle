import { describe, expect, it } from "vitest";

import { plainDateSchema, yearMonthSchema } from "../date-schemas";
import {
  formatCreatedOn,
  formatDateWithYear,
  formatFileSize,
  formatInteger,
  formatMoney,
  formatMonthName,
  formatPercent,
  formatShortDate,
  formatSignedMoney,
  initials,
  plural,
} from "../format";

const nbsp = (value: string) => value.replace(/\s/g, " ");
const d = (value: string) => plainDateSchema.parse(value);

describe("money and numbers", () => {
  it("formats integer pesos with es-AR separators and no decimals", () => {
    expect(nbsp(formatMoney(2136000))).toBe("$ 2.136.000");
  });

  it("shows dollars with their own symbol and the same separators", () => {
    expect(nbsp(formatMoney(2136000, "USD"))).toBe("US$ 2.136.000");
    expect(nbsp(formatSignedMoney(-15000, "USD"))).toBe("− US$ 15.000");
  });

  it("uses a typographic minus for negatives", () => {
    expect(nbsp(formatSignedMoney(-15000))).toBe("− $ 15.000");
  });

  it("formats integers and percents", () => {
    expect(formatInteger(720000)).toBe("720.000");
    expect(formatPercent(0.9032)).toBe("90 %");
  });

  it("formats file sizes", () => {
    expect(formatFileSize(1.3 * 1_048_576)).toBe("1,3 MB");
    expect(formatFileSize(20_000)).toBe("20 KB");
  });
});

describe("dates in Spanish", () => {
  it("formats short and full dates", () => {
    expect(formatShortDate(d("2027-01-03"))).toBe("dom 3 ene");
    expect(formatDateWithYear(d("2027-01-03"))).toBe("3 ene 2027");
    expect(formatMonthName(yearMonthSchema.parse("2027-01"))).toBe("enero");
  });
});

describe("text helpers", () => {
  it("pluralizes and builds initials", () => {
    expect(plural(1, "noche", "noches")).toBe("1 noche");
    expect(plural(7, "noche", "noches")).toBe("7 noches");
    expect(initials("Lucía Fernández")).toBe("LF");
  });
});

describe("formatCreatedOn", () => {
  it("shows the day and month of this year", () => {
    expect(formatCreatedOn("2026-12-03T15:00:00.000Z", d("2026-12-16"))).toBe("3 dic");
  });

  it("uses the day in Argentina (UTC−3)", () => {
    expect(formatCreatedOn("2026-12-03T01:30:00.000Z", d("2026-12-16"))).toBe("2 dic");
  });

  it("adds the year when it isn't the current one", () => {
    expect(formatCreatedOn("2025-12-03T15:00:00.000Z", d("2026-12-16"))).toBe("3 dic 2025");
  });
});

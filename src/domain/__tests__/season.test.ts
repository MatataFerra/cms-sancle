import { describe, expect, it } from "vitest";
import { DEFAULT_SEASON_WINDOW, seasonFor } from "@/domain/season";
import { date, month } from "./test-utils";

describe("seasonFor", () => {
  it("resolves a wrapping season from a month in the new year", () => {
    expect(seasonFor(month("2027-01"), DEFAULT_SEASON_WINDOW)).toEqual({
      label: "Temporada 26/27",
      start: date("2026-11-01"),
      end: date("2027-04-01"),
      days: 151,
    });
  });

  it("resolves a wrapping season from its first month", () => {
    expect(seasonFor(month("2026-11"), DEFAULT_SEASON_WINDOW)).toEqual(
      seasonFor(month("2027-01"), DEFAULT_SEASON_WINDOW),
    );
  });

  it("returns null outside the window", () => {
    expect(seasonFor(month("2026-07"), DEFAULT_SEASON_WINDOW)).toBeNull();
    expect(seasonFor(month("2027-04"), DEFAULT_SEASON_WINDOW)).toBeNull();
  });

  it("counts a leap-year season", () => {
    const season = seasonFor(month("2028-02"), DEFAULT_SEASON_WINDOW);
    expect(season?.start).toBe(date("2027-11-01"));
    expect(season?.end).toBe(date("2028-04-01"));
    expect(season?.days).toBe(152);
  });

  it("resolves a non-wrapping window", () => {
    expect(seasonFor(month("2027-02"), { startMonth: 1, endMonth: 3 })).toEqual({
      label: "Temporada 2027",
      start: date("2027-01-01"),
      end: date("2027-04-01"),
      days: 90,
    });
  });

  it("handles a single-month window", () => {
    const window = { startMonth: 12, endMonth: 12 };
    const season = seasonFor(month("2026-12"), window);
    expect(season?.label).toBe("Temporada 2026");
    expect(season?.days).toBe(31);
    expect(seasonFor(month("2027-01"), window)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import { seedBookings } from "@/data/seed";

import { buildMonthGrid, countTurnovers } from "../calendar-grid";
import { month } from "./test-utils";

const january = buildMonthGrid(month("2027-01"), seedBookings);
const cell = (iso: string) => {
  const found = january.flat().find((c) => c.date === iso);
  if (!found) throw new Error(`no cell ${iso}`);
  return found;
};

describe("buildMonthGrid", () => {
  it("lays out Monday-first weeks, padding with days of other months", () => {
    // Jan 1 2027 is a Friday → grid starts Monday Dec 28.
    expect(january).toHaveLength(6);
    expect(january[0]?.[0]?.date).toBe("2026-12-28");
    expect(january[0]?.[0]?.inMonth).toBe(false);
    expect(january[0]?.[4]?.date).toBe("2027-01-01");
  });

  it("always uses six weeks so every month has the same height", () => {
    // Feb 2027 fits in exactly four weeks; May 2027 needs six.
    for (const m of ["2027-02", "2027-01", "2027-05"]) {
      const grid = buildMonthGrid(month(m), []);
      expect(grid).toHaveLength(6);
      expect(grid.every((week) => week.length === 7)).toBe(true);
    }
    const february = buildMonthGrid(month("2027-02"), []);
    expect(february[0]?.[0]?.date).toBe("2027-02-01");
    expect(february[5]?.[6]?.date).toBe("2027-03-14");
    expect(february[4]?.[0]?.inMonth).toBe(false);
  });

  it("splits check-in and check-out days into halves", () => {
    const checkIn = cell("2027-01-03");
    expect(checkIn.morning).toBeNull();
    expect(checkIn.afternoon?.id).toBe("booking-fernandez");
    expect(checkIn.afternoonStarts).toBe(true);

    const checkOut = cell("2027-01-02");
    expect(checkOut.morning?.id).toBe("booking-gomez");
    expect(checkOut.morningEnds).toBe(true);
    expect(checkOut.afternoon).toBeNull();
  });

  it("marks turnovers and leaves room for the knot in the label", () => {
    const day = cell("2027-01-14");
    expect(day.turnover).toBe(true);
    expect(day.label?.booking.id).toBe("booking-rossi");
    expect(day.label?.afterTurnover).toBe(true);
  });

  it("repeats the label every Monday while the stay continues, clipped to the bar", () => {
    // Rossi 14–21: Monday 18 continues the stay with 3 nights left.
    const monday = cell("2027-01-18");
    expect(monday.label).toMatchObject({ startsHere: false, maxWidthPct: 3 * 100 + 50 });
  });

  it("clips labels at the end of the row", () => {
    // Benítez checks in Sunday 24 → only half a cell left in that row.
    expect(cell("2027-01-24").label?.maxWidthPct).toBe(50);
  });

  it("counts January turnovers (10, 14 and 31)", () => {
    expect(countTurnovers(month("2027-01"), seedBookings)).toBe(3);
  });
});

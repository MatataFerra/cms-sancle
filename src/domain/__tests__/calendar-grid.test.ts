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
    // Jan 1 2027 is a Friday → grid starts Monday Dec 28; 31 days need 5 weeks.
    expect(january).toHaveLength(5);
    expect(january[0]?.[0]?.date).toBe("2026-12-28");
    expect(january[0]?.[0]?.inMonth).toBe(false);
    expect(january[0]?.[4]?.date).toBe("2027-01-01");
  });

  it("uses six weeks when the month needs them", () => {
    expect(buildMonthGrid(month("2027-05"), [])).toHaveLength(6);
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

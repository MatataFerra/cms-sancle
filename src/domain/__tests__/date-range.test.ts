import { describe, expect, it } from "vitest";

import {
  dayState,
  defaultStay,
  latestCheckOut,
  monthWeeks,
  selectDate,
  type RangeSelection,
} from "../date-range";
import { date } from "./test-utils";

// Someone stays Feb 10 → Feb 14 (nights 10, 11, 12, 13).
const others = [{ checkIn: date("2027-02-10"), checkOut: date("2027-02-14") }];
const empty: RangeSelection = { phase: "start", checkIn: null, checkOut: null };

describe("date range selection", () => {
  it("picks check-in, then check-out", () => {
    const a = selectDate(empty, date("2027-02-03"), others);
    expect(a).toEqual({ phase: "end", checkIn: "2027-02-03", checkOut: null });
    const b = selectDate(a, date("2027-02-07"), others);
    expect(b).toEqual({ phase: "start", checkIn: "2027-02-03", checkOut: "2027-02-07" });
  });

  it("allows checking out the day the next guest arrives (turnover)", () => {
    const a = selectDate(empty, date("2027-02-05"), others);
    expect(dayState(date("2027-02-10"), a, others).disabled).toBe(false);
    expect(selectDate(a, date("2027-02-10"), others).checkOut).toBe("2027-02-10");
  });

  it("blocks check-outs past the next taken night", () => {
    const a = selectDate(empty, date("2027-02-05"), others);
    expect(dayState(date("2027-02-11"), a, others).disabled).toBe(true);
    expect(selectDate(a, date("2027-02-16"), others)).toEqual(a);
  });

  it("allows checking in the day the other guest leaves, not during their stay", () => {
    expect(dayState(date("2027-02-13"), empty, others).disabled).toBe(true);
    expect(dayState(date("2027-02-14"), empty, others).disabled).toBe(false);
  });

  it("restarts when tapping a day before the check-in", () => {
    const a = selectDate(empty, date("2027-02-20"), others);
    expect(selectDate(a, date("2027-02-16"), others)).toEqual({
      phase: "end",
      checkIn: "2027-02-16",
      checkOut: null,
    });
  });

  it("marks the nights in range", () => {
    const done: RangeSelection = {
      phase: "start",
      checkIn: date("2027-02-03"),
      checkOut: date("2027-02-05"),
    };
    expect(dayState(date("2027-02-04"), done, others).inRange).toBe(true);
    expect(dayState(date("2027-02-05"), done, others)).toMatchObject({
      inRange: false,
      isCheckOut: true,
    });
  });

  it("finds the latest check-out", () => {
    expect(latestCheckOut(others, date("2027-02-01"))).toBe("2027-02-10");
    expect(latestCheckOut(others, date("2027-02-14"))).toBeNull();
  });
});

describe("monthWeeks", () => {
  it("starts on Monday and pads the edges", () => {
    // February 2027 starts on a Monday and has 28 days: exactly 4 weeks.
    const feb = monthWeeks(date("2027-02-01"), 28);
    expect(feb).toHaveLength(4);
    expect(feb[0]?.[0]).toBe("2027-02-01");
    // January 2027 starts on a Friday.
    const jan = monthWeeks(date("2027-01-01"), 31);
    expect(jan[0]?.slice(0, 5)).toEqual([null, null, null, null, "2027-01-01"]);
  });
});

describe("defaultStay", () => {
  it("suggests a week", () => {
    expect(defaultStay(date("2027-02-20"), others)).toEqual({
      checkIn: "2027-02-20",
      checkOut: "2027-02-27",
    });
  });

  it("stops at the next arrival", () => {
    expect(defaultStay(date("2027-02-06"), others).checkOut).toBe("2027-02-10");
  });
});

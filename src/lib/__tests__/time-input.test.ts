import { describe, expect, it } from "vitest";

import { parseTimeText, timeCompletion, timeText } from "../time-input";

describe("parseTimeText", () => {
  it.each([
    ["16", "16:00"],
    ["9", "09:00"],
    ["0", "00:00"],
    ["1630", "16:30"],
    ["930", "09:30"],
    ["0930", "09:30"],
    ["163", "16:30"],
    ["16:30", "16:30"],
    ["16.30", "16:30"],
    ["16 30", "16:30"],
    ["16hs", "16:00"],
    ["16:", "16:00"],
    ["16:3", "16:30"],
    ["9:05", "09:05"],
  ])("reads %s as %s", (typed, time) => {
    expect(parseTimeText(typed)).toBe(time);
  });

  it.each(["", ":", ":30", "24", "99", "1675", "16:75"])("rejects %o", (typed) => {
    expect(parseTimeText(typed)).toBeNull();
  });
});

describe("timeCompletion", () => {
  it.each([
    ["16", ":00"],
    ["9", ":00"],
    ["16:", "00"],
    ["9:", "00"],
    ["16:3", "0"],
    ["9:3", "0"],
    ["16:30", ""],
    ["9:30", ""],
    ["1630", ""],
    ["", ""],
    ["25", ""],
  ])("after %o shows %o", (text, rest) => {
    expect(timeCompletion(text)).toBe(rest);
  });
});

describe("timeText", () => {
  it("drops letters and extra digits", () => {
    expect(timeText("16 pm")).toBe("16:");
    expect(timeText("163045")).toBe("1630");
    expect(timeText("16:305")).toBe("16:30");
  });
});

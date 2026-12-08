import { describe, expect, it } from "vitest";

import {
  BOOKING_COLORS,
  contrastRatio,
  DARK_TEXT,
  LIGHT_TEXT,
  OWNER_USE_HEX,
  textColorOn,
} from "../colors";

describe("textColorOn", () => {
  it("uses white on dark palette colors and dark text on light ones", () => {
    expect(textColorOn(BOOKING_COLORS.ocean.hex)).toBe(LIGHT_TEXT);
    expect(textColorOn(OWNER_USE_HEX)).toBe(LIGHT_TEXT);
    expect(textColorOn("#F7B98A")).toBe(DARK_TEXT);
  });

  it("always reaches at least AA large-text contrast on the palette", () => {
    for (const { hex } of Object.values(BOOKING_COLORS)) {
      expect(contrastRatio(hex, textColorOn(hex))).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("palette", () => {
  it("never includes the owner-use color", () => {
    const hexes = Object.values(BOOKING_COLORS).map((c) => c.hex);
    expect(hexes).not.toContain(OWNER_USE_HEX);
  });
});

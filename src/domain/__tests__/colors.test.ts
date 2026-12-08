import { describe, expect, it } from "vitest";

import {
  BOOKING_COLOR_IDS,
  BOOKING_COLORS,
  colorForName,
  contrastRatio,
  DARK_TEXT,
  LIGHT_TEXT,
  overlay,
  OWNER_USE_HEX,
  PENDING_STRIPES,
  pendingStripeTone,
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

describe("booking bar labels stay readable (WCAG AA, 4.5:1)", () => {
  it.each(Object.entries(BOOKING_COLORS))("%s: solid and with pending stripes", (_id, { hex }) => {
    const text = textColorOn(hex);
    expect(contrastRatio(hex, text)).toBeGreaterThanOrEqual(4.5);
    const { rgb, alpha } = PENDING_STRIPES[pendingStripeTone(hex)];
    expect(contrastRatio(overlay(hex, rgb, alpha), text)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("colorForName", () => {
  it("is stable and ignores case and spaces", () => {
    expect(colorForName("Ana Admin")).toBe(colorForName(" ana admin "));
    expect(BOOKING_COLOR_IDS).toContain(colorForName("Pablo Gómez"));
  });
});

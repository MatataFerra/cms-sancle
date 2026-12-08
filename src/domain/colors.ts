/**
 * Guest booking palette (spec §3). Bookings store the palette id, not the hex, so the
 * UI can map it to a theme token (`bg-booking-sea`…) that adapts to dark mode.
 */
export const BOOKING_COLORS = {
  sea: { label: "Verde mar", hex: "#1F6F6B" },
  ocean: { label: "Azul océano", hex: "#2F5D9E" },
  lifeguard: { label: "Naranja guardavidas", hex: "#E2622E" },
  sand: { label: "Arena", hex: "#B8862B" },
  plum: { label: "Ciruela", hex: "#7A4E8C" },
  raspberry: { label: "Frambuesa", hex: "#C2456B" },
  olive: { label: "Oliva", hex: "#5E7A2E" },
  sky: { label: "Celeste", hex: "#0E7C93" },
} as const;

export type BookingColor = keyof typeof BOOKING_COLORS;

export const BOOKING_COLOR_IDS = Object.keys(BOOKING_COLORS) as [BookingColor, ...BookingColor[]];

/** Reserved for owner use; not part of the palette, so no guest booking can pick it. */
export const OWNER_USE_HEX = "#26363A";

export const LIGHT_TEXT = "#FFFFFF";
export const DARK_TEXT = "#1B1205";

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

/** White or near-black text over a bar, whichever contrasts more (spec §3). */
export function textColorOn(backgroundHex: string): typeof LIGHT_TEXT | typeof DARK_TEXT {
  return contrastRatio(backgroundHex, LIGHT_TEXT) >= contrastRatio(backgroundHex, DARK_TEXT)
    ? LIGHT_TEXT
    : DARK_TEXT;
}

/**
 * "Falta seña" draws stripes over the bar. They must not eat the label's contrast: bars
 * with light text get dark stripes, bars with dark text get light ones.
 */
export const PENDING_STRIPES = {
  light: { rgb: 255, alpha: 0.42 },
  dark: { rgb: 0, alpha: 0.22 },
} as const;

export function pendingStripeTone(backgroundHex: string): keyof typeof PENDING_STRIPES {
  return textColorOn(backgroundHex) === LIGHT_TEXT ? "dark" : "light";
}

/** `hex` seen through a stripe of gray `rgb` at `alpha` (for contrast checks). */
export function overlay(hex: string, rgb: number, alpha: number): string {
  const channel = (i: number) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - alpha) + rgb * alpha)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** A stable palette color for a person (avatars), from their name or email. */
export function colorForName(name: string): BookingColor {
  let hash = 0;
  for (const char of name.trim().toLowerCase())
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return BOOKING_COLOR_IDS[hash % BOOKING_COLOR_IDS.length] ?? "sea";
}

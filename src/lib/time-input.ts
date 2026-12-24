/**
 * 24-hour time typed by hand: "16" is 16:00 and "930" is 09:30. The browser's own time field
 * follows the browser's language, so it asks many people for a. m./p. m., which Argentina
 * doesn't use.
 */

/** What can be typed: digits and one separator ("16.30" and "16,30" count as "16:30"). */
export function timeText(typed: string): string {
  const [hours = "", ...rest] = typed
    .replace(/[.,;\s]/g, ":")
    .replace(/[^\d:]/g, "")
    .split(":");
  const text = rest.length > 0 ? `${hours.slice(0, 2)}:${rest.join("").slice(0, 2)}` : hours;
  return text.slice(0, text.includes(":") ? 5 : 4);
}

function clock(hours: string, minutes: string): string | null {
  if (hours === "" || Number(hours) > 23) return null;
  // "16:3" is on its way to 16:30, not 16:03.
  const full = minutes.padEnd(2, "0");
  return Number(full) > 59 ? null : `${hours.padStart(2, "0")}:${full}`;
}

/** The time meant by what was typed, as "HH:MM", or null when it isn't one. */
export function parseTimeText(typed: string): string | null {
  const text = timeText(typed);
  if (text.includes(":")) {
    const [hours = "", minutes = ""] = text.split(":");
    return clock(hours, minutes);
  }
  if (text.length <= 2) return clock(text, "");
  if (text.length === 4) return clock(text.slice(0, 2), text.slice(2));
  // Three digits: "930" is 9:30; when that can't be ("163"), it's 16:3…
  return clock(text.slice(0, 1), text.slice(1)) ?? clock(text.slice(0, 2), text.slice(2));
}

/** What's left to complete the time, shown in gray after the text: "16" → ":00". */
export function timeCompletion(text: string): string {
  if (parseTimeText(text) === null) return "";
  if (text.includes(":")) return "0".repeat(5 - text.length - (text.indexOf(":") === 1 ? 1 : 0));
  return text.length <= 2 ? ":00" : "";
}

/**
 * Live formatting for peso amounts: the field shows "100.000" while the form keeps "100000".
 * Pure helpers so the caret logic can be tested without a DOM.
 */

/** Longest amount we accept (999.999.999.999), well under Number.MAX_SAFE_INTEGER. */
export const MAX_MONEY_DIGITS = 12;

/** Digits only, no leading zeros (a lone "0" stays: an expense may cost nothing yet). */
export function moneyDigits(text: string): string {
  const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return digits.slice(0, MAX_MONEY_DIGITS);
}

/** "1234567" → "1.234.567" (es-AR thousands separator). */
export function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** How many digits sit left of `caret` in `text` (what the caret position means). */
export function digitsBefore(text: string, caret: number): number {
  return text.slice(0, caret).replace(/\D/g, "").length;
}

/** Caret index in `formatted` right after its `count`-th digit. */
export function caretAfterDigits(formatted: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted.charAt(i)) && ++seen === count) return i + 1;
  }
  return formatted.length;
}

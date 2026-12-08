import { checkEmail } from "disposable-check";

export const THROWAWAY_EMAIL_MESSAGE =
  "Ese email es descartable (de los que duran unos minutos). Usá uno que se revise de verdad.";

/**
 * Throwaway inboxes (10minutemail, Mailinator & co.) can't receive an invitation days later
 * nor recover a password, so they're refused wherever an address enters the app.
 * The blocklist is ~64 KB gzipped: keep this on the server, never in a client component.
 */
export function isThrowawayEmail(email: string): boolean {
  return checkEmail(email).verdict === "disposable";
}

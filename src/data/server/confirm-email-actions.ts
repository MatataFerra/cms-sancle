"use server";

import { headers } from "next/headers";

import { auth } from "@/auth/auth";
import { readConfirmation } from "@/auth/confirm-email";

export type ConfirmEmailResult = { ok: true } | { ok: false; error: string };

/**
 * Confirms the address of an emailed link and signs this browser in as its account, replacing
 * any other session. Only from the button in /confirmar-email, which says which account it is:
 * opening a link someone else sent must not switch accounts on its own.
 */
export async function confirmEmailAction(token: string): Promise<ConfirmEmailResult> {
  const invalid = {
    ok: false,
    error: "El enlace venció o ya se usó. Ingresá, o registrate de nuevo para recibir otro.",
  } as const;
  const pending = typeof token === "string" ? await readConfirmation(token) : null;
  if (!pending || pending.confirmed) return invalid;
  try {
    // Signs in too (autoSignInAfterVerification); the nextCookies plugin sets the cookie.
    await auth.api.verifyEmail({ query: { token }, headers: await headers() });
    return { ok: true };
  } catch (error) {
    console.error("Couldn't confirm the email", error);
    return { ok: false, error: "No pudimos confirmar tu email. Probá de nuevo." };
  }
}

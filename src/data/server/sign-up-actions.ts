"use server";

import { z } from "zod";

import { isThrowawayEmail, THROWAWAY_EMAIL_MESSAGE } from "@/domain/email";

/**
 * Says up front why a throwaway address won't work. better-auth answers every refused sign-up
 * with a fake success (so nobody can probe which emails have accounts), which would leave the
 * person waiting for a link that never comes. This only says whether the address is
 * throwaway, which reveals nothing about accounts. The real gate is the hook in auth.ts.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- Server Actions must be async.
export async function throwawayEmailError(email: unknown): Promise<string | null> {
  const parsed = z.string().max(320).safeParse(email);
  if (!parsed.success) return null;
  return isThrowawayEmail(parsed.data) ? THROWAWAY_EMAIL_MESSAGE : null;
}

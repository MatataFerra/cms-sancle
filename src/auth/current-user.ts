import "server-only";

import { connection } from "next/server";

import { SEED_USER } from "@/data/seed";

/**
 * The signed-in user. Until better-auth lands (feat/auth) this is the simulated owner from
 * the seed, so the database stage can run end to end. This branch must not reach `main`
 * before auth replaces it.
 */
export async function getCurrentUser(): Promise<{ id: string; name: string; email: string }> {
  // Per-request, like reading the session cookie will be.
  await connection();
  return SEED_USER;
}

import "server-only";

import { verifyJWT } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { env } from "@/env";

/** What better-auth signs for a first confirmation; its change-email links carry `updateTo`. */
const payloadSchema = z.object({ email: z.email(), updateTo: z.undefined().optional() });

export type PendingConfirmation = { email: string; confirmed: boolean };

/** The address a confirmation link is for, or null when the link is expired or not ours. */
export async function readConfirmation(token: string): Promise<PendingConfirmation | null> {
  const payload = payloadSchema.safeParse(await verifyJWT(token, env.BETTER_AUTH_SECRET));
  if (!payload.success) return null;
  const user = await db.query.user.findFirst({
    columns: { email: true, emailVerified: true },
    where: eq(schema.user.email, payload.data.email.toLowerCase()),
  });
  return user ? { email: user.email, confirmed: user.emailVerified } : null;
}

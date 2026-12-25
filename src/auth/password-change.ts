import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import { and, eq } from "drizzle-orm";

import { db } from "@/db/client";
import * as schema from "@/db/schema";

/**
 * A password change waits for the owner of the mailbox to confirm it. The new password is
 * kept only as its hash, next to the hash of the emailed code, in better-auth's verification
 * table: one pending change per user, replaced by a newer request.
 */
export const PASSWORD_CHANGE_TTL_MS = 60 * 60 * 1000;

export function passwordChangeKey(userId: string) {
  return `password-change:${userId}`;
}

export function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

type Pending = { codeHash: string; passwordHash: string };

/** The pending change this code confirms for this user, or null (wrong, used or expired). */
export async function findPasswordChange(userId: string, code: string): Promise<Pending | null> {
  if (!code) return null;
  const row = await db.query.verification.findFirst({
    columns: { value: true, expiresAt: true },
    where: eq(schema.verification.identifier, passwordChangeKey(userId)),
  });
  if (!row || row.expiresAt.getTime() <= Date.now()) return null;
  const pending = JSON.parse(row.value) as Pending;
  const expected = Buffer.from(pending.codeHash, "hex");
  const given = Buffer.from(hashCode(code), "hex");
  return expected.length === given.length && timingSafeEqual(expected, given) ? pending : null;
}

/** Whether the user already has a way to sign in: a password, or Google. */
export async function hasLogin(userId: string): Promise<boolean> {
  const row = await db.query.account.findFirst({
    columns: { id: true },
    where: eq(schema.account.userId, userId),
  });
  return row !== undefined;
}

/** The password hash of the user's email-and-password login, or null (Google only). */
export async function credentialHash(userId: string): Promise<string | null> {
  const row = await db.query.account.findFirst({
    columns: { password: true },
    where: and(eq(schema.account.userId, userId), eq(schema.account.providerId, "credential")),
  });
  return row?.password ?? null;
}

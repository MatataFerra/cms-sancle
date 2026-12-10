import { createHash, randomBytes } from "node:crypto";

/** A fresh sign-up key for one invitation email, and the hash we keep (`invitation-proof.ts`). */
export function newSignupKey(): { key: string; hash: string } {
  const key = randomBytes(32).toString("base64url");
  return { key, hash: hashSignupKey(key) };
}

export function hashSignupKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

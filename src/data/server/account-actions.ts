"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth/auth";
import { getAccountOwner, getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { routes } from "@/lib/routes";

import { loadAccountView } from "./queries";

/**
 * Deactivates the signed-in account: it's signed out everywhere and nothing works until it
 * signs in again and chooses to reactivate. Refused while it's the only owner of a property
 * other people work on. Returns an error message, or nothing when it's done.
 */
export async function deactivateAccountAction(): Promise<string | undefined> {
  const user = await getCurrentUser();
  const { blockers } = await loadAccountView();
  if (blockers.length > 0) {
    return `Sos el único propietario de ${blockers.join(", ")}. Sumá otro propietario o quitá a los demás miembros antes de desactivar tu cuenta.`;
  }
  await db.update(schema.user).set({ disabledAt: new Date() }).where(eq(schema.user.id, user.id));
  // This browser's cookie first, then every other session.
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
  await db.delete(schema.session).where(eq(schema.session.userId, user.id));
  return undefined;
}

/** Signing in to a deactivated account and confirming brings it back as it was. */
export async function reactivateAccountAction() {
  const user = await getAccountOwner();
  await db.update(schema.user).set({ disabledAt: null }).where(eq(schema.user.id, user.id));
  redirect(routes.properties());
}

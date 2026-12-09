import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db/client";
import { routes } from "@/lib/routes";

import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; email: string; emailVerified: boolean };

/** The session for this request (deduplicated per render), or null when signed out. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/**
 * The session checked against the database, skipping the 5-minute cookie cache. For the
 * signed-out screens, which redirect when you're already in: a cached session can outlive a
 * revoked one (password reset) and send you back and forth between /ingresar and the app.
 */
export async function getFreshSession() {
  return auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
}

/**
 * The signed-in user. Redirects to /ingresar when there's no valid session — every data
 * query and Server Action goes through this, so the proxy's cookie check is only a shortcut.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const user = await getAccountOwner();
  // A deactivated account sees only the screen that offers to reactivate it.
  if (await disabledAt(user.id)) redirect(routes.reactivateAccount());
  return user;
}

/**
 * The signed-in user even when the account is deactivated. Only for the reactivation screen
 * and its action; everything else goes through getCurrentUser().
 */
export async function getAccountOwner(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) redirect(routes.signIn());
  const { id, name, email, emailVerified } = session.user;
  return { id, name, email, emailVerified };
}

/**
 * When the account was deactivated, or null. Read from the database once per request, not
 * from the session: its cookie cache could say "deactivated" for minutes after reactivating.
 */
export const disabledAt = cache(async (userId: string): Promise<Date | null> => {
  const row = await db.query.user.findFirst({
    columns: { disabledAt: true },
    where: (u, { eq }) => eq(u.id, userId),
  });
  return row?.disabledAt ?? null;
});

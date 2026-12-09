import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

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
  const session = await getSession();
  if (!session) redirect(routes.signIn());
  const { id, name, email, emailVerified } = session.user;
  return { id, name, email, emailVerified };
}

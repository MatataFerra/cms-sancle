import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { routes } from "@/lib/routes";

import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; email: string };

/** The session for this request (deduplicated per render), or null when signed out. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/**
 * The signed-in user. Redirects to /ingresar when there's no valid session — every data
 * query and Server Action goes through this, so the proxy's cookie check is only a shortcut.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) redirect(routes.signIn());
  const { id, name, email } = session.user;
  return { id, name, email };
}

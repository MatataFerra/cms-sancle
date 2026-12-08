import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate: no session cookie → /ingresar. It only reads the cookie (no database);
 * the real check happens in getCurrentUser() on every query and Server Action.
 */
export function proxy(request: NextRequest) {
  // The landing is public; it sends signed-in visitors on to their properties itself.
  if (request.nextUrl.pathname === "/") return NextResponse.next();
  if (getSessionCookie(request)) return NextResponse.next();
  const url = new URL("/ingresar", request.url);
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/" && next !== "/propiedades") url.searchParams.set("volver", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except auth screens, the auth API, invitations, static assets and the files
  // crawlers and link previews read (robots, sitemap, manifest, Open Graph image).
  matcher: [
    "/((?!api/auth|ingresar|registrarse|recuperar|restablecer|invitacion|_next/static|_next/image|favicon.ico|icon|apple-icon|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|opengraph-image|twitter-image|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};

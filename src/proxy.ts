import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate: no session cookie → /ingresar. It only reads the cookie (no database);
 * the real check happens in getCurrentUser() on every query and Server Action.
 */
export function proxy(request: NextRequest) {
  const hasSession = Boolean(getSessionCookie(request));
  // The landing is public. With a session it redirects here, before any HTML is sent, so the
  // landing never flashes on the way to the app. A stale cookie lands on /propiedades, which
  // sends it on to /ingresar (that one checks the real session, so there's no loop).
  if (request.nextUrl.pathname === "/") {
    return hasSession
      ? NextResponse.redirect(new URL("/propiedades", request.url))
      : NextResponse.next();
  }
  if (hasSession) return NextResponse.next();
  const url = new URL("/ingresar", request.url);
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/" && next !== "/propiedades") url.searchParams.set("volver", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except auth screens, the legal pages, the guides, the auth API, invitations, static assets
  // and the files crawlers and link previews read (robots, sitemap, manifest, Open Graph image).
  matcher: [
    "/((?!api/auth|terminos|privacidad|guias|ingresar|registrarse|recuperar|restablecer|confirmar-email|invitacion|_next/static|_next/image|favicon.ico|icon|apple-icon|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|opengraph-image|twitter-image|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};

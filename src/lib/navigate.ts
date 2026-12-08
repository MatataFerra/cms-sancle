/**
 * Full page load. Use it whenever the session changes (sign in, sign out, password reset):
 * the client router keeps earlier pages — their state and the redirects they answered with
 * under the previous session — and reusing them can loop or show a stale form.
 */
export function hardNavigate(href: string) {
  window.location.assign(href);
}

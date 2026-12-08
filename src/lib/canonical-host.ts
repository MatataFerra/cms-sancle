/**
 * Redirects that send every other host of the app to the canonical one (BETTER_AUTH_URL):
 * better-auth only trusts that origin, so signing in from `www.` or the old `*.vercel.app`
 * address would fail. Nothing to do while the canonical URL is itself one of the aliases.
 */
export function canonicalHostRedirects(appUrl: string | undefined, aliases: string[]) {
  if (!appUrl) return [];
  const canonical = new URL(appUrl);
  if (canonical.protocol !== "https:") return [];
  const hosts = [`www.${canonical.host}`, ...aliases].filter((host) => host !== canonical.host);
  return hosts.map((host) => ({
    source: "/:path*",
    has: [{ type: "host" as const, value: host }],
    destination: `${canonical.origin}/:path*`,
    permanent: false,
  }));
}

import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

/** Only the sign-in screen is public; everything else is behind an account. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/propiedades",
        "/equipo",
        "/invitacion/",
        "/restablecer",
        "/confirmar-email",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
    host: siteUrl.origin,
  };
}

import type { MetadataRoute } from "next";

import { GUIDES, lastModified } from "@/features/guides/guides";
import { routes } from "@/lib/routes";
import { siteUrl } from "@/lib/site";

/** The public pages: the rest needs an account, so there's nothing for a search engine there. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: new URL("/", siteUrl).href, changeFrequency: "monthly", priority: 1 },
    { url: new URL("/ingresar", siteUrl).href, changeFrequency: "monthly", priority: 0.8 },
    { url: new URL("/registrarse", siteUrl).href, changeFrequency: "yearly", priority: 0.6 },
    { url: new URL(routes.guides(), siteUrl).href, changeFrequency: "weekly", priority: 0.7 },
    ...GUIDES.map((guide) => ({
      url: new URL(routes.guide(guide.slug), siteUrl).href,
      lastModified: lastModified(guide),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: new URL("/terminos", siteUrl).href, changeFrequency: "yearly", priority: 0.2 },
    { url: new URL("/privacidad", siteUrl).href, changeFrequency: "yearly", priority: 0.2 },
  ];
}

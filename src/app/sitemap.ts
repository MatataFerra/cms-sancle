import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

/** The public pages: the rest needs an account, so there's nothing for a search engine there. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: new URL("/", siteUrl).href, changeFrequency: "monthly", priority: 1 },
    { url: new URL("/ingresar", siteUrl).href, changeFrequency: "monthly", priority: 0.8 },
    { url: new URL("/registrarse", siteUrl).href, changeFrequency: "yearly", priority: 0.6 },
    { url: new URL("/terminos", siteUrl).href, changeFrequency: "yearly", priority: 0.2 },
    { url: new URL("/privacidad", siteUrl).href, changeFrequency: "yearly", priority: 0.2 },
  ];
}

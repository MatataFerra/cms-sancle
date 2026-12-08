import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

/** Lets the app be added to the home screen and open full screen, like an installed app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    lang: "es-AR",
    start_url: "/propiedades",
    scope: "/",
    display: "standalone",
    background_color: "#f2f5f4",
    theme_color: "#10282e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

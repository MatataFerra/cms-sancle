import createMDX from "@next/mdx";
import type { NextConfig } from "next";

import "./src/env";

import { canonicalHostRedirects } from "./src/lib/canonical-host";

/** The project's own Vercel address, kept working by redirecting to the custom domain. */
const VERCEL_ALIAS = "cms-sancle.vercel.app";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers() {
    return Promise.resolve([
      {
        source: "/:path*",
        headers: [
          // Nobody can frame the app (clickjacking), not even a sibling subdomain.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ]);
  },
  redirects() {
    return Promise.resolve([
      ...canonicalHostRedirects(process.env.BETTER_AUTH_URL, [VERCEL_ALIAS]),
      {
        // Any slug except "nueva" (the new-property form).
        source: "/propiedades/:slug((?!nueva$)[^/]+)",
        destination: "/propiedades/:slug/calendario",
        permanent: false,
      },
      {
        // Confirmation links emailed before /confirmar-email existed (they last 24 hours).
        source: "/api/auth/verify-email",
        destination: "/confirmar-email",
        permanent: false,
      },
    ]);
  },
};

/** The guides (`src/content/guias/*.mdx`) are imported as components; no MDX pages. */
const withMDX = createMDX({});

export default withMDX(nextConfig);

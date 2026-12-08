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
  redirects() {
    return Promise.resolve([
      ...canonicalHostRedirects(process.env.BETTER_AUTH_URL, [VERCEL_ALIAS]),
      { source: "/", destination: "/propiedades", permanent: false },
      {
        // Any slug except "nueva" (the new-property form).
        source: "/propiedades/:slug((?!nueva$)[^/]+)",
        destination: "/propiedades/:slug/calendario",
        permanent: false,
      },
    ]);
  },
};

export default nextConfig;

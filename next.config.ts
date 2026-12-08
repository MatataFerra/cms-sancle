import type { NextConfig } from "next";

import "./src/env";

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
      { source: "/", destination: "/propiedades", permanent: false },
      {
        source: "/propiedades/:slug",
        destination: "/propiedades/:slug/calendario",
        permanent: false,
      },
    ]);
  },
};

export default nextConfig;

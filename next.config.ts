import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Lets the dev server be opened by address as well as by name (walk-throughs use the address).
  allowedDevOrigins: ["127.0.0.1"],
  partialPrefetching: true,
  // Pages from a product that sold credits and plans. Nothing is sold here: send old links to the studio.
  async redirects() {
    return ["pricing", "enterprise", "wallet", "invite"].flatMap((name) => [
      { source: `/${name}`, destination: "/explore", permanent: false },
      { source: `/${name}/:path*`, destination: "/explore", permanent: false },
    ]);
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

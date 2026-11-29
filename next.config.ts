import type { NextConfig } from "next";

/**
 * TrialSignpost is a fully client-side app. It is exported as static HTML/JS into `out/` and talks
 * to ClinicalTrials.gov, the map tile host and (optionally) the user's own AI provider directly
 * from the browser. There is no TrialSignpost server.
 */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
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

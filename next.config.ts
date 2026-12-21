import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/strategies", destination: "/systems", permanent: false },
      {
        source: "/strategies/:slug*",
        destination: "/systems/:slug*",
        permanent: false,
      },
      {
        source: "/how-it-works",
        destination: "/execution-flow",
        permanent: false,
      },
      { source: "/products", destination: "/software", permanent: false },
      {
        source: "/automation-lab",
        destination: "/bot-studio",
        permanent: false,
      },
      { source: "/portal", destination: "/member-area", permanent: false },
    ];
  },
};

export default nextConfig;

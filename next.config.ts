import type { NextConfig } from "next";

const supabaseHost = "*.supabase.co";

const nextConfig: NextConfig = {
  // Every page reads live data (stock, orders, prices), so we render on each request
  // instead of using Cache Components.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" },
    ],
  },
};

export default nextConfig;

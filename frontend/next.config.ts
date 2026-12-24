import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async rewrites() {
    const backend = process.env.BACKEND_URL?.replace(/\/+$/, "");
    if (!backend) return [];
    const parsed = new URL(backend);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("BACKEND_URL must be an HTTP or HTTPS server address.");
    return { fallback: [
      { source: "/api/:path*", destination: backend + "/api/:path*" },
      { source: "/uploads/:path*", destination: backend + "/uploads/:path*" },
    ] };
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

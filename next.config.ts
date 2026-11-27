import type { NextConfig } from "next";
import path from "path";

const upstream = (
  process.env.API_UPSTREAM_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  async rewrites() {
    if (!upstream || process.env.NODE_ENV === "production") return [];
    return {
      beforeFiles: [
        {
          source: "/agent/:path*",
          destination: `${upstream}/agent/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;

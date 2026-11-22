import type { NextConfig } from "next";

const apiUrl = (
  process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3002"
).replace(/\/+$/, "");

console.log("[Next Config] API rewrite destination:", apiUrl);

if (process.env.VERCEL && !process.env.API_INTERNAL_URL) {
  throw new Error("API_INTERNAL_URL is missing in Vercel");
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;

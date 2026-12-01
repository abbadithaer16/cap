import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: `next build` writes the whole site to ./out
  output: "export",
  // /design -> /design/index.html, which every static host serves without rewrites
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  // No floating Next.js badge, even in `npm run dev` (production never has one).
  devIndicators: false,
  // The repository root has its own package-lock.json (another app);
  // pin Turbopack to this folder so it does not pick the parent as root.
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;

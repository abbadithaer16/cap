import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

// BRAND=<id> builds the brand in brands/<id>/brand.config.ts into out-<id>/
// (see README). Without it, ./brand.config.ts is built into out/ as before.
const brand = process.env.BRAND?.trim();
if (brand && !/^[a-z0-9-]+$/.test(brand)) throw new Error(`BRAND=${brand}: use lowercase letters, digits and "-"`);
const brandConfig = brand ? `./brands/${brand}/brand.config.ts` : null;
if (brandConfig && !fs.existsSync(path.resolve(__dirname, brandConfig))) {
  throw new Error(`BRAND=${brand}: ${brandConfig} not found`);
}

// The brand's home page: the 3D designer section brings the whole designer
// into the home page's JavaScript, so brands without it get an empty stand-in.
const selected = require(path.resolve(__dirname, brandConfig ?? "./brand.config.ts")).default as { home?: string[] };
const plannerOnHome = selected.home?.includes("planner") ?? false;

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
  turbopack: {
    root: path.resolve(__dirname),
    resolveAlias: {
      ...(brandConfig ? { "@/brand.config": brandConfig } : {}),
      ...(plannerOnHome ? {} : { "@/components/sections/PlannerSection": "./components/sections/PlannerSection.off.tsx" }),
    },
  },
};

export default function config(phase: string): NextConfig {
  // With output "export", a custom distDir is the export folder (build files stay in .next).
  return brand && phase === PHASE_PRODUCTION_BUILD ? { ...nextConfig, distDir: `out-${brand}` } : nextConfig;
}

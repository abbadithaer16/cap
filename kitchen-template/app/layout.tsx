import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { CSSProperties } from "react";

import brand from "@/brand.config";
import { DEFAULT_LANG, PREFIXED_LANGS, dirOf } from "@/lib/site";

import "./globals.css";

// All fonts are self-hosted files in app/fonts (OFL licences next to them).
// Only Manrope is preloaded; the others load when a page uses them.
const manrope = localFont({
  src: [
    { path: "./fonts/manrope-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/manrope-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
  fallback: ["Segoe UI", "system-ui", "sans-serif"],
});

const almarai = localFont({
  src: [
    { path: "./fonts/almarai-arabic-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/almarai-arabic-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-almarai",
  display: "swap",
  preload: false,
  fallback: ["Segoe UI", "Tahoma", "sans-serif"],
});

// Noto Kufi Arabic for Arabic headings: a 14 KB subset at weight 700 (scripts/make-kufi-subset.sh).
const kufi = localFont({
  src: "./fonts/noto-kufi-arabic-700.woff2",
  weight: "700",
  style: "normal",
  variable: "--font-kufi",
  display: "swap",
  preload: false,
  fallback: ["Segoe UI", "Tahoma", "sans-serif"],
});

// Brand name as text, used only while a brand has no logo file.
const cormorant = localFont({
  src: "./fonts/cormorant-garamond-latin-600-normal.woff2",
  weight: "600",
  style: "normal",
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  ...(brand.siteUrl ? { metadataBase: new URL(brand.siteUrl) } : {}),
  applicationName: brand.name[DEFAULT_LANG],
  // Demo: <meta name="robots" content="noindex, nofollow"> on every page (or just "noindex", see demoRobots).
  robots: brand.demo ? (brand.demoRobots === "noindex" ? { index: false } : { index: false, follow: false }) : undefined,
  icons: brand.icon
    ? {
        icon: [{ url: brand.icon, type: "image/png", sizes: "512x512" }],
        apple: [brand.appleIcon ? { url: brand.appleIcon, sizes: "180x180" } : { url: brand.icon, sizes: "512x512" }],
      }
    : undefined,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: brand.colors.dark,
};

/**
 * The static HTML of /ar/… pages is built with this same layout, so <html>
 * gets the right lang/dir from the URL before the first paint. The page
 * content itself sits in <div class="lang-root" lang dir>, correct without JS.
 */
const langScript = `(function(){var m=location.pathname.match(/^\\/(${PREFIXED_LANGS.join("|")})(\\/|$)/);if(m){var d=document.documentElement;d.lang=m[1];d.dir=m[1]==="ar"?"rtl":"ltr";}})();`;

const brandColors = {
  "--brand-accent": brand.colors.accent,
  "--brand-accent-hover": brand.colors.accentHover,
  "--brand-dark": brand.colors.dark,
  "--brand-light": brand.colors.light,
  "--brand-ink": brand.colors.ink,
  ...(brand.colors.onAccent ? { "--brand-on-accent": brand.colors.onAccent } : {}),
} as CSSProperties;

/** Opt-in looks, read by globals.css: dark text on a light accent, accent-coloured section lines. */
const looks: Record<string, string> = {
  ...(brand.colors.onAccent ? { "data-on-accent": "" } : {}),
  ...(brand.accentLines ? { "data-accent-lines": "" } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang={DEFAULT_LANG}
      dir={dirOf(DEFAULT_LANG)}
      style={brandColors}
      {...looks}
      className={`${manrope.variable} ${almarai.variable} ${kufi.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
        {/* Preview image while siteUrl is not set (with siteUrl, the page metadata writes full URLs). */}
        {brand.ogImage && !brand.siteUrl && (
          <>
            <meta property="og:image" content={brand.ogImage} />
            <meta property="og:image:type" content="image/jpeg" />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
            <meta name="twitter:image" content={brand.ogImage} />
          </>
        )}
      </head>
      <body className="min-h-dvh bg-page text-ink antialiased">{children}</body>
    </html>
  );
}

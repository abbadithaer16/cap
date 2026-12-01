import type { Metadata } from "next";

import brand from "@/brand.config";
import { dictionary } from "@/i18n";
import { LANGS, brandVars, fill, localePath } from "@/lib/site";
import type { Lang } from "@/lib/site";

/** Title, description and link-preview data for the home ("/") or design ("/design/") page. */
export function pageMetadata(lang: Lang, page: "/" | "/design/"): Metadata {
  const d = dictionary(lang).meta;
  const vars = brandVars(lang);
  const title = page === "/" ? fill(d.title, vars) : `${d.designTitle} | ${brand.name[lang]}`;
  const description = page === "/" ? fill(d.description, vars) : d.designDescription;
  const path = localePath(lang, page);
  // Canonical URLs and the preview image need the final address (siteUrl).
  const withUrl: Metadata = brand.siteUrl
    ? {
        alternates: { canonical: path, languages: Object.fromEntries(LANGS.map((l) => [l, localePath(l, page)])) },
      }
    : {};
  // Link previews: same card on every page, in the page language.
  const ogTitle = fill(d.ogTitle, vars);
  const ogDescription = d.ogDescription;
  const image = brand.ogImage ? { url: brand.ogImage, width: 1200, height: 630, alt: fill(d.ogImageAlt, vars) } : null;
  const absolute = Boolean(brand.siteUrl);
  return {
    title: { absolute: title },
    description,
    ...withUrl,
    openGraph: {
      type: "website",
      siteName: brand.name[lang],
      title: ogTitle,
      description: ogDescription,
      locale: lang === "ar" ? "ar" : "en",
      // Without siteUrl, app/layout.tsx writes the image tags with a relative path.
      ...(absolute ? { url: path, ...(image ? { images: [image] } : {}) } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      ...(absolute && image ? { images: [{ url: image.url, alt: image.alt }] } : {}),
    },
  };
}

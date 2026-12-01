import type { Metadata } from "next";

import brand from "@/brand.config";
import { HERO_POSTER } from "@/components/Hero";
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
  return {
    title: { absolute: title },
    description,
    ...withUrl,
    openGraph: {
      type: "website",
      siteName: brand.name[lang],
      title,
      description,
      locale: lang === "ar" ? "ar" : "en",
      ...(brand.siteUrl ? { url: path, images: [{ url: HERO_POSTER }] } : {}),
    },
  };
}

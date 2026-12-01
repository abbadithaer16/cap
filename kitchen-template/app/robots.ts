import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// Crawling stays allowed on purpose: while the site is a demo, every page
// carries <meta name="robots" content="noindex, nofollow">, and crawlers
// can only see that tag if they are allowed to fetch the page.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" } };
}

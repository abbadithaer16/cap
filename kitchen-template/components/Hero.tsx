import { Box, ExternalLink } from "lucide-react";
import { createElement } from "react";

import brand from "@/brand.config";
import { HeroPreview } from "@/components/HeroPreview";
import { Logo } from "@/components/Logo";
import { plannerOnHome } from "@/components/pages/configurator";
import { WhatsAppGlyph } from "@/components/kitchen-configurator/icons";
import { btn, container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { catalogFor } from "@/kitchen.catalog";
import { picture } from "@/lib/assets";
import { fill, localePath, waLink } from "@/lib/site";
import type { Lang } from "@/lib/site";

/** Render of the preview design, shown until the live 3D preview is ready. */
export const HERO_POSTER = "/configurator/kitchen-preview.jpg";

export function Hero({ lang }: { lang: Lang }) {
  if (brand.hero === "logo") return <LogoHero lang={lang} />;
  const d = dictionary(lang);
  const { hero } = d;
  const poster = picture(HERO_POSTER);
  const rating = brand.rating;
  // "4.9 ★ on Google · 25 reviews": the star is drawn in the accent colour.
  const [ratingBefore, ratingAfter] = rating ? fill(d.rating, { score: rating.score, count: rating.count }).split("★") : ["", ""];
  return (
    <section aria-labelledby="hero-title" className={`${container} pt-8 pb-14 sm:pt-12 lg:pt-16 lg:pb-24`}>
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <div>
          <p className="flex items-center gap-3 text-sm font-bold text-muted">
            <span className="h-0.5 w-8 shrink-0 bg-accent" aria-hidden="true" />
            {brand.tagline[lang]} · {brand.city[lang]}
          </p>
          <h1 id="hero-title" className="mt-4 text-[2.1rem] leading-[1.2] font-bold text-ink sm:text-5xl lg:text-[3.4rem]">
            {hero.title}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{hero.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={localePath(lang, "/design/")} className={`${btn.primary} grow sm:grow-0`}>
              <Box className="size-5" aria-hidden="true" />
              {hero.primaryCta}
            </a>
            <a href={waLink(lang, hero.visitMessage)} target="_blank" rel="noopener noreferrer" className={`${btn.secondary} grow sm:grow-0`}>
              <WhatsAppGlyph className="size-5" />
              {hero.secondaryCta}
            </a>
          </div>
          {rating && (
            <a
              href={rating.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={fill(d.ratingLink, { score: rating.score, count: rating.count })}
              className="mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 text-sm font-bold text-ink transition-colors hover:border-ink/40"
            >
              <span dir="ltr">{ratingBefore.trim()}</span>
              <span className="text-base leading-none text-accent" aria-hidden="true">
                ★
              </span>
              <span>{ratingAfter.trim()}</span>
              <ExternalLink className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
            </a>
          )}
        </div>
        <HeroPreview
          config={catalogFor(lang, brand.planner?.hide, { show: brand.planner?.show, catalog: brand.catalog })}
          poster={poster ? { src: poster.src, srcSet: poster.srcSet, width: poster.width, height: poster.height } : null}
          labels={{ alt: hero.posterAlt, caption: hero.posterCaption, hint: hero.previewHint, link: hero.previewLink }}
          designHref={localePath(lang, "/design/")}
        />
      </div>
    </section>
  );
}

/**
 * Hero with the logo (brand.hero "logo"): logo, `since`, the title, one line
 * and one button into the 3D designer (on this page when it is here).
 * brand.logoHero can make it dark, add the tagline and a WhatsApp button;
 * the Google rating shows when the brand has one.
 */
function LogoHero({ lang }: { lang: Lang }) {
  const d = dictionary(lang);
  const { hero } = d;
  const { dark = false, tagline = false, whatsapp = false } = brand.logoHero ?? {};
  const rating = brand.rating;
  const variant = dark ? "onDark" : "onLight";
  // A wide logo (name next to the emblem) is set lower than a round or square one.
  const pic = picture(brand.logo[variant]);
  const wide = pic?.width && pic.height ? pic.width / pic.height > 1.6 : false;
  const designHref = plannerOnHome ? "#planner" : localePath(lang, "/design/");
  const start = (
    <a href={designHref} className={`${btn.primary} ${whatsapp ? "w-full sm:w-auto sm:min-w-56" : "mt-8 w-full max-w-xs"}`}>
      <Box className="size-5" aria-hidden="true" />
      {hero.primaryCta}
    </a>
  );
  const line = dark ? "bg-accent/70" : "bg-line";
  // Only the parts this brand uses, as separate children (no empty slots in the page data).
  const parts = [
    wide ? (
      <Logo lang={lang} variant={variant} height={{ mobile: 88, desktop: 120 }} className="h-22 lg:h-30" />
    ) : (
      <Logo lang={lang} variant={variant} height={{ mobile: 120, desktop: 152 }} className="h-30 lg:h-38" />
    ),
    brand.since && (
      <p className={`mt-3 flex items-center gap-3 text-sm font-bold ${dark ? "text-white/75" : "text-muted"}`}>
        <span className={`h-px w-8 ${line}`} aria-hidden="true" />
        {brand.since[lang]}
        <span className={`h-px w-8 ${line}`} aria-hidden="true" />
      </p>
    ),
    tagline && (
      <p className={`mt-5 flex items-center gap-3 text-sm font-bold sm:text-base ${dark ? "text-accent" : "text-accent-ink"}`}>
        <span className={`h-px w-6 shrink-0 sm:w-10 ${line}`} aria-hidden="true" />
        {brand.tagline[lang]} · {brand.city[lang]}
        <span className={`h-px w-6 shrink-0 sm:w-10 ${line}`} aria-hidden="true" />
      </p>
    ),
    <h1
      id="hero-title"
      className={`mt-6 max-w-3xl text-[1.9rem] leading-[1.3] font-bold ${dark ? "text-white" : "text-ink"} sm:text-5xl lg:text-[3.2rem]`}
    >
      {hero.title}
    </h1>,
    <p className={`mt-4 max-w-2xl text-lg leading-relaxed ${dark ? "text-white/75" : "text-muted"}`}>{hero.lead}</p>,
    whatsapp ? (
      <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
        {start}
        <a
          href={waLink(lang, hero.visitMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${dark ? btn.secondaryOnDark : btn.secondary} w-full sm:w-auto`}
        >
          <WhatsAppGlyph className="size-5" />
          {hero.secondaryCta}
        </a>
      </div>
    ) : (
      start
    ),
    rating && <RatingBadge lang={lang} dark={dark} />,
  ].filter(Boolean);
  return (
    <section aria-labelledby="hero-title" className={dark ? "on-dark bg-dark text-white" : "bg-soft"}>
      {createElement("div", { className: `${container} flex flex-col items-center py-10 text-center sm:py-14 lg:py-20` }, ...parts)}
    </section>
  );
}

/** "4.9 ★ on Google · 25 reviews", linking to the Google Maps listing (the star in the accent colour). */
function RatingBadge({ lang, dark }: { lang: Lang; dark: boolean }) {
  const d = dictionary(lang);
  const rating = brand.rating!;
  const [before, after] = fill(d.rating, { score: rating.score, count: rating.count }).split("★");
  return (
    <a
      href={rating.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={fill(d.ratingLink, { score: rating.score, count: rating.count })}
      className={`mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${
        dark ? "border-white/20 bg-white/5 text-white hover:border-accent" : "border-ink/15 bg-white text-ink hover:border-ink/40"
      }`}
    >
      <span dir="ltr">{before.trim()}</span>
      <span className="text-base leading-none text-accent" aria-hidden="true">
        ★
      </span>
      <span>{after.trim()}</span>
      <ExternalLink className={`size-3.5 shrink-0 ${dark ? "text-white/60" : "text-muted"}`} aria-hidden="true" />
    </a>
  );
}

import { Box, ExternalLink } from "lucide-react";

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
 */
function LogoHero({ lang }: { lang: Lang }) {
  const { hero } = dictionary(lang);
  return (
    <section aria-labelledby="hero-title" className="bg-soft">
      <div className={`${container} flex flex-col items-center py-10 text-center sm:py-14 lg:py-20`}>
        <Logo lang={lang} variant="onLight" height={{ mobile: 120, desktop: 152 }} className="h-30 lg:h-38" />
        {brand.since && (
          <p className="mt-3 flex items-center gap-3 text-sm font-bold text-muted">
            <span className="h-px w-8 bg-line" aria-hidden="true" />
            {brand.since[lang]}
            <span className="h-px w-8 bg-line" aria-hidden="true" />
          </p>
        )}
        <h1 id="hero-title" className="mt-6 max-w-3xl text-[1.9rem] leading-[1.3] font-bold text-ink sm:text-5xl lg:text-[3.2rem]">
          {hero.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{hero.lead}</p>
        <a href={plannerOnHome ? "#planner" : localePath(lang, "/design/")} className={`${btn.primary} mt-8 w-full max-w-xs`}>
          <Box className="size-5" aria-hidden="true" />
          {hero.primaryCta}
        </a>
      </div>
    </section>
  );
}

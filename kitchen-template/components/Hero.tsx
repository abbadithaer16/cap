import { Box } from "lucide-react";

import brand from "@/brand.config";
import { HeroPreview } from "@/components/HeroPreview";
import { WhatsAppGlyph } from "@/components/kitchen-configurator/icons";
import { btn, container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { catalogFor } from "@/kitchen.catalog";
import { picture } from "@/lib/assets";
import { localePath, waLink } from "@/lib/site";
import type { Lang } from "@/lib/site";

/** Render of the preview design, shown until the live 3D preview is ready. */
export const HERO_POSTER = "/configurator/kitchen-preview.jpg";

export function Hero({ lang }: { lang: Lang }) {
  const { hero } = dictionary(lang);
  const poster = picture(HERO_POSTER);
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
        </div>
        <HeroPreview
          config={catalogFor(lang)}
          poster={poster ? { src: poster.src, srcSet: poster.srcSet, width: poster.width, height: poster.height } : null}
          labels={{ alt: hero.posterAlt, caption: hero.posterCaption, hint: hero.previewHint, link: hero.previewLink }}
          designHref={localePath(lang, "/design/")}
        />
      </div>
    </section>
  );
}

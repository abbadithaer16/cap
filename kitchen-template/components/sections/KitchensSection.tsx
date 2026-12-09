import { ArrowRight } from "lucide-react";

import brand from "@/brand.config";
import { realMeasurements, startHref } from "@/components/pages/configurator";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { picture } from "@/lib/assets";
import { localePath } from "@/lib/site";
import type { Lang } from "@/lib/site";

/**
 * "Start from one of our kitchens" (brand.home "kitchens"): a card per
 * brand kitchen; tapping one loads it in the 3D designer.
 * A row you swipe on phones, three columns on larger screens.
 */
export function KitchensSection({ lang }: { lang: Lang }) {
  const d = dictionary(lang).kitchens;
  const kitchens = (brand.kitchens ?? []).flatMap((k) => {
    const photo = picture(k.photo);
    return photo ? [{ ...k, photo }] : [];
  });
  if (kitchens.length === 0) return null;
  const design = localePath(lang, "/design/");
  return (
    <section id="kitchens" aria-labelledby="kitchens-title" className="border-t border-line/30">
      <div className={`${container} py-12 lg:py-20`}>
        <h2 id="kitchens-title" className="text-2xl font-bold sm:text-4xl">
          {d.title}
        </h2>
        <p className="mt-2 text-muted">{d.hint}</p>
        <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0">
          {kitchens.map((k) => (
            <li key={k.id} className="w-[80%] shrink-0 snap-start sm:w-auto">
              <a
                href={startHref(design, k.id)}
                className="group flex h-full flex-col overflow-hidden rounded-md border border-line/30 bg-white transition-colors hover:border-accent focus-visible:border-accent"
              >
                <span className="block aspect-[16/10] overflow-hidden bg-line/15">
                  <img
                    src={k.photo.src}
                    srcSet={k.photo.srcSet}
                    sizes="(min-width: 640px) 33vw, 80vw"
                    width={k.photo.width}
                    height={k.photo.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </span>
                <span className="flex flex-1 flex-col p-4">
                  <span className="font-display text-lg leading-snug font-bold">{k.title[lang]}</span>
                  {k.blurb && <span className="mt-1 text-[15px] leading-snug text-muted">{k.blurb[lang]}</span>}
                  <span className="mt-auto inline-flex min-h-10 items-center gap-1 pt-3 text-sm font-bold text-accent-ink">
                    {realMeasurements ? dictionary(lang).projects.applyStyle : d.open}
                    <ArrowRight className="size-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

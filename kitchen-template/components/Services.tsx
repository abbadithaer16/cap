import { Bath, CookingPot, Microwave, Palette, Shirt, Sofa } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import brand from "@/brand.config";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import type { ServiceIcon } from "@/lib/brand-types";
import type { Lang } from "@/lib/site";

const ICONS: Record<ServiceIcon, LucideIcon> = {
  kitchen: CookingPot,
  wardrobe: Shirt,
  vanity: Bath,
  living: Sofa,
  appliance: Microwave,
  design: Palette,
};

/** The brand's services from brand.config.ts: a line icon, a title and one line each. */
export function Services({ lang }: { lang: Lang }) {
  const services = brand.services ?? [];
  if (services.length === 0) return null;
  return (
    <section id="services" aria-labelledby="services-title" className="border-t border-line/30">
      <div className={`${container} py-14 lg:py-24`}>
        <h2 id="services-title" className="text-3xl font-bold sm:text-4xl">
          {dictionary(lang).services.title}
        </h2>
        <ul className="mt-8 grid border-t border-line/30 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
          {services.map((s) => {
            const Icon = ICONS[s.icon];
            return (
              <li key={s.title.en} className="flex items-center gap-4 border-b border-line/30 py-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-md border border-accent/70 text-ink" aria-hidden="true">
                  <Icon className="size-6" strokeWidth={1.5} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg leading-snug font-bold">{s.title[lang]}</h3>
                  <p className="text-[15px] leading-snug text-muted">{s.text[lang]}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

import { PencilRuler, Rotate3d, Ruler, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import type { Lang } from "@/lib/site";

const ICONS: Record<string, LucideIcon> = {
  "made-to-order": PencilRuler,
  "design-3d": Rotate3d,
  measure: Ruler,
  install: Wrench,
};

export function Services({ lang }: { lang: Lang }) {
  const { services } = dictionary(lang);
  return (
    <section id="services" aria-labelledby="services-title" className="border-t border-line/30">
      <div className={`${container} grid gap-10 py-14 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:py-24`}>
        <div>
          <h2 id="services-title" className="text-3xl font-bold sm:text-4xl">
            {services.title}
          </h2>
          <p className="mt-4 max-w-sm text-muted">{services.lead}</p>
        </div>
        <ul className="border-t border-line/30">
          {services.items.map((s) => {
            const Icon = ICONS[s.icon] ?? PencilRuler;
            return (
              <li key={s.title} className="flex gap-5 border-b border-line/30 py-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-md border border-accent/60 text-ink" aria-hidden="true">
                  <Icon className="size-6" strokeWidth={1.6} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="mt-1 text-muted">{s.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

import { MapPin } from "lucide-react";

import brand from "@/brand.config";
import { WhatsAppGlyph } from "@/components/kitchen-configurator/icons";
import { btn, container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { fullAddress, mapsUrl, waLink, whatsappDisplay } from "@/lib/site";
import type { Lang } from "@/lib/site";

export function Location({ lang }: { lang: Lang }) {
  const { contact } = dictionary(lang);
  return (
    <section id="contact" aria-labelledby="contact-title" className="border-t border-line/30 bg-soft">
      <div className={`${container} grid gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-24`}>
        <div>
          <h2 id="contact-title" className="text-3xl font-bold sm:text-4xl">
            {contact.title}
          </h2>
          <dl className="mt-8 space-y-6">
            <div className="flex gap-4">
              <dt className="mt-1 shrink-0">
                <MapPin className="size-5 text-accent-ink" aria-hidden="true" />
                <span className="sr-only">{contact.address}</span>
              </dt>
              <dd className="font-display text-xl leading-relaxed font-bold sm:text-2xl">{fullAddress(lang)}</dd>
            </div>
            <div className="flex gap-4">
              <dt className="mt-1 shrink-0">
                <WhatsAppGlyph className="size-5 text-accent-ink" />
                <span className="sr-only">{contact.whatsapp}</span>
              </dt>
              <dd>
                <a href={waLink(lang)} target="_blank" rel="noopener noreferrer" className="text-lg font-bold underline-offset-4 hover:underline" dir="ltr">
                  {whatsappDisplay}
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col justify-end gap-3 lg:pb-1">
          <a href={waLink(lang)} target="_blank" rel="noopener noreferrer" className={btn.primary}>
            <WhatsAppGlyph className="size-5" />
            {contact.whatsapp}
          </a>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={btn.secondary} aria-label={`${contact.openMap}: ${brand.name[lang]}`}>
            <MapPin className="size-5" aria-hidden="true" />
            {contact.openMap}
          </a>
        </div>
      </div>
    </section>
  );
}

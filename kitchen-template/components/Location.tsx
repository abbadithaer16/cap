import { MapPin, Navigation, Phone } from "lucide-react";

import { WhatsAppGlyph } from "@/components/kitchen-configurator/icons";
import { btn, container } from "@/components/ui";
import brand from "@/brand.config";
import { dictionary } from "@/i18n";
import { fullAddress, mapsUrl, telLink, waLink, whatsappDisplay } from "@/lib/site";
import type { Lang } from "@/lib/site";

export function Location({ lang }: { lang: Lang }) {
  const { contact } = dictionary(lang);
  const row = "flex min-h-11 items-center text-lg font-bold underline-offset-4 hover:underline";
  return (
    <section id="contact" aria-labelledby="contact-title" className="border-t border-line/30 bg-soft">
      <div className={`${container} grid gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-24`}>
        <div>
          <h2 id="contact-title" className="text-3xl font-bold sm:text-4xl">
            {contact.title}
          </h2>
          <dl className="mt-8 space-y-5">
            <div className="flex gap-4">
              <dt className="mt-1.5 shrink-0">
                <MapPin className="size-5 text-accent-ink" aria-hidden="true" />
                <span className="sr-only">{contact.address}</span>
              </dt>
              <dd className="font-display text-xl leading-relaxed font-bold">{fullAddress(lang)}</dd>
            </div>
            {brand.phone && telLink && (
              <div className="flex items-center gap-4">
                <dt className="shrink-0">
                  <Phone className="size-5 text-accent-ink" aria-hidden="true" />
                  <span className="sr-only">{contact.phone}</span>
                </dt>
                <dd>
                  <a href={telLink} className={row} dir="ltr">
                    {brand.phone}
                  </a>
                </dd>
              </div>
            )}
            {(!brand.phone || whatsappDisplay !== brand.phone) && (
              <div className="flex items-center gap-4">
                <dt className="shrink-0">
                  <WhatsAppGlyph className="size-5 text-accent-ink" />
                  <span className="sr-only">{contact.whatsapp}</span>
                </dt>
                <dd>
                  <a href={waLink(lang)} target="_blank" rel="noopener noreferrer" className={row} dir="ltr">
                    {whatsappDisplay}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="flex flex-col justify-end gap-3 lg:pb-1">
          <a href={waLink(lang)} target="_blank" rel="noopener noreferrer" className={btn.primary}>
            <WhatsAppGlyph className="size-5" />
            {contact.whatsapp}
          </a>
          <div className={`grid gap-3 ${telLink ? "sm:grid-cols-2" : ""}`}>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={`${btn.secondary} px-3`}>
              <Navigation className="size-5 shrink-0" aria-hidden="true" />
              {contact.directions}
            </a>
            {telLink && (
              <a href={telLink} className={`${btn.secondary} px-3`}>
                <Phone className="size-5 shrink-0" aria-hidden="true" />
                {contact.call}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

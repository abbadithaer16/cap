import { Clock, Mail, MapPin, Navigation } from "lucide-react";

import brand from "@/brand.config";
import { WhatsAppGlyph } from "@/components/kitchen-configurator/icons";
import { btn, container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { waLink, whatsappDisplay } from "@/lib/site";
import type { Lang } from "@/lib/site";

const searchUrl = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/** Showrooms with a map link each, then opening hours, WhatsApp and email (brand.home "showrooms"). */
export function Showrooms({ lang }: { lang: Lang }) {
  const d = dictionary(lang);
  const s = d.showrooms;
  const rooms = brand.showrooms ?? [];
  const link = "font-bold underline-offset-4 hover:underline";
  return (
    <section id="contact" aria-labelledby="showrooms-title" className="border-t border-line/30 bg-soft">
      <div className={`${container} py-14 lg:py-24`}>
        <h2 id="showrooms-title" className="text-3xl font-bold sm:text-4xl">
          {s.title}
        </h2>
        {rooms.length > 0 && (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {rooms.map((r) => (
              <li key={r.name.en} className="flex flex-col rounded-md border border-line/30 bg-white p-5">
                <h3 className="flex items-center gap-2 text-xl font-bold">
                  <MapPin className="size-5 shrink-0" aria-hidden="true" />
                  {r.name[lang]}
                </h3>
                <p className="mt-2 leading-relaxed text-muted">{r.address[lang]}</p>
                <a
                  href={r.mapsUrl ?? searchUrl(`${r.address[lang]}, ${brand.city[lang]}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${btn.secondary} mt-4 self-start px-4`}
                >
                  <Navigation className="size-5 shrink-0" aria-hidden="true" />
                  {s.map}
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <dl className="grid gap-4 sm:grid-cols-3">
            {brand.hours && (
              <div>
                <dt className="flex items-center gap-2 text-sm text-muted">
                  <Clock className="size-4 shrink-0" aria-hidden="true" />
                  {s.hours}
                </dt>
                <dd className="mt-1 font-bold">{brand.hours[lang]}</dd>
              </div>
            )}
            <div>
              <dt className="flex items-center gap-2 text-sm text-muted">
                <WhatsAppGlyph className="size-4 shrink-0" />
                {s.whatsapp}
              </dt>
              <dd className="mt-1">
                <a href={waLink(lang)} target="_blank" rel="noopener noreferrer" className={link} dir="ltr">
                  {whatsappDisplay}
                </a>
              </dd>
            </div>
            {brand.email && (
              <div className="min-w-0">
                <dt className="flex items-center gap-2 text-sm text-muted">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  {s.email}
                </dt>
                <dd className="mt-1">
                  <a href={`mailto:${brand.email}`} className={`${link} break-all`} dir="ltr">
                    {brand.email}
                  </a>
                </dd>
              </div>
            )}
          </dl>
          <a href={waLink(lang)} target="_blank" rel="noopener noreferrer" className={btn.primary}>
            <WhatsAppGlyph className="size-5" />
            {d.chatOnWhatsapp}
          </a>
        </div>
      </div>
    </section>
  );
}

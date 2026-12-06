import { Phone } from "lucide-react";

import brand from "@/brand.config";
import { Logo } from "@/components/Logo";
import { SnapchatGlyph, TikTokGlyph } from "@/components/SocialGlyphs";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { fill } from "@/lib/site";
import type { Lang } from "@/lib/site";

/**
 * Small footer: the logo and the demo notice. Light by default; with
 * `footer: "dark"` in brand.config.ts, dark like the header. A dark footer
 * also lists `phones` and `social` when the brand has them.
 */
export function Footer({ lang }: { lang: Lang }) {
  const name = brand.name[lang];
  const note = brand.demo ? fill(dictionary(lang).footer.demo, { brand: name }) : `© ${new Date().getFullYear()} ${name}`;
  if (brand.footer === "dark" && (brand.phones?.length || brand.social)) return <ContactFooter lang={lang} note={note} />;
  if (brand.footer === "dark") {
    return (
      <footer className="on-dark bg-dark text-white">
        <div className={`${container} flex flex-col items-center gap-3 py-8 text-center sm:flex-row sm:justify-between sm:text-start`}>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <Logo lang={lang} variant="onDark" height={{ mobile: 48, desktop: 48 }} className="h-12" loading="lazy" />
            <p className="text-sm font-bold text-white/90">{name}</p>
          </div>
          <p className="text-xs text-white/70">{note}</p>
        </div>
      </footer>
    );
  }
  return (
    <footer className="border-t border-line/30 bg-page">
      <div className={`${container} flex flex-col items-center gap-3 py-6 text-center sm:flex-row sm:justify-between sm:text-start`}>
        <Logo lang={lang} variant="onLight" height={{ mobile: 28, desktop: 28 }} className="h-7" loading="lazy" />
        <p className="text-xs text-muted">{note}</p>
      </div>
    </footer>
  );
}

/** Dark footer with the logo and tagline, call links for each number and the social accounts. */
function ContactFooter({ lang, note }: { lang: Lang; note: string }) {
  const d = dictionary(lang).footer;
  const phones = brand.phones ?? [];
  const social = [
    { href: brand.social?.tiktok, label: d.tiktok, Glyph: TikTokGlyph },
    { href: brand.social?.snapchat, label: d.snapchat, Glyph: SnapchatGlyph },
  ].filter((s): s is typeof s & { href: string } => Boolean(s.href));
  const heading = "text-xs font-bold tracking-wide text-accent";
  return (
    <footer className="on-dark bg-dark text-white">
      <div className={`${container} grid gap-8 py-10 text-center sm:grid-cols-[1.2fr_1fr] sm:text-start lg:grid-cols-[1.3fr_1.2fr_1fr] lg:py-12`}>
        <div className="flex flex-col items-center gap-3 sm:items-start">
          <Logo lang={lang} variant="onDark" height={{ mobile: 56, desktop: 56 }} className="h-14" loading="lazy" />
          <p className="text-sm text-white/70">
            {brand.tagline[lang]} · {brand.city[lang]}
          </p>
        </div>
        {phones.length > 0 && (
          <div>
            <h2 className={heading}>{d.call}</h2>
            <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {phones.map((n) => (
                <li key={n}>
                  <a
                    href={`tel:${n.replace(/[^\d+]/g, "")}`}
                    dir="ltr"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-3.5 text-sm font-bold tabular-nums transition-colors hover:border-accent hover:text-accent"
                  >
                    <Phone className="size-4 shrink-0 text-accent" aria-hidden="true" />
                    {n}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {social.length > 0 && (
          <div>
            <h2 className={heading}>{d.follow}</h2>
            <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {social.map(({ href, label, Glyph }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-3.5 text-sm font-bold transition-colors hover:border-accent hover:text-accent"
                  >
                    <Glyph className="size-4 shrink-0" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="border-t border-white/10">
        <p className={`${container} py-4 text-center text-xs text-white/60 sm:text-start`}>{note}</p>
      </div>
    </footer>
  );
}

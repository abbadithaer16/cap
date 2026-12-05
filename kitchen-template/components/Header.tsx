import { ExternalLink, Languages } from "lucide-react";

import brand from "@/brand.config";
import { Logo } from "@/components/Logo";
import { MobileMenu } from "@/components/MobileMenu";
import { WhatsAppGlyph } from "@/components/kitchen-configurator/icons";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { fill, localePath, otherLang, waLink } from "@/lib/site";
import type { Lang } from "@/lib/site";

export function navItems(lang: Lang) {
  const d = dictionary(lang).nav;
  return [
    { label: d.design, href: localePath(lang, "/design/") },
    { label: d.projects, href: localePath(lang, "/#projects") },
    { label: d.services, href: localePath(lang, "/#services") },
    { label: d.contact, href: localePath(lang, "/#contact") },
  ];
}

/**
 * Dark header with the light logo. `switchPath` is this page's path, used
 * for the language button (e.g. "/design/" -> "/ar/design/").
 */
export function Header({ lang, switchPath = "/", compact = false }: { lang: Lang; switchPath?: string; compact?: boolean }) {
  const d = dictionary(lang);
  const other = otherLang(lang);
  const od = dictionary(other);
  const nav = brand.header?.nav === false ? [] : navItems(lang);
  const showWhatsapp = brand.header?.whatsapp !== false;
  // Language button, WhatsApp button and menu; with brand.header or brand.mainSite, only the ones asked for.
  const classic = nav.length > 0 && showWhatsapp && !brand.mainSite;

  const langLink = (
    <a
      href={localePath(other, switchPath)}
      hrefLang={other}
      lang={other}
      aria-label={od.switchTo}
      className="lang-label inline-flex min-h-11 items-center gap-1 rounded-full border border-white/30 px-2.5 text-sm font-bold text-white transition-colors hover:border-white"
    >
      <Languages className="size-4 shrink-0 max-[379px]:hidden" aria-hidden="true" />
      {od.langName}
    </a>
  );
  const whatsappButton = (
    <a
      href={waLink(lang)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex size-11 items-center justify-center gap-2 rounded-md bg-accent text-sm font-bold text-white transition-colors hover:bg-accent-hover sm:w-auto sm:px-4"
      aria-label={d.chatOnWhatsapp}
    >
      <WhatsAppGlyph className="size-5" />
      <span className="hidden sm:inline">{d.whatsapp}</span>
    </a>
  );
  const menu = <MobileMenu items={nav} labels={{ menu: d.menu, open: d.openMenu, close: d.closeMenu }} />;

  return (
    <header className={`on-dark ${compact ? "relative" : "sticky top-0"} z-40 bg-dark text-white`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
      >
        {d.skipToContent}
      </a>
      <div className={`${container} flex ${compact ? "h-14 lg:h-16" : "h-16 lg:h-18"} items-center justify-between gap-2`}>
        <a href={localePath(lang, "/")} className="flex min-h-11 min-w-0 items-center" aria-label={fill(d.homeLink, { brand: brand.name[lang] })}>
          <Logo lang={lang} variant="onDark" height={{ mobile: 36, desktop: 40 }} className="h-8 min-[380px]:h-9 lg:h-10" />
        </a>

        {nav.length > 0 && (
          <nav aria-label={d.mainMenu} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="rounded-md px-3 py-2 text-[15px] font-bold text-white/85 transition-colors hover:text-accent">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {classic ? (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {langLink}
            {whatsappButton}
            {menu}
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {brand.mainSite && (
              <a
                href={brand.mainSite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-bold text-white/85 transition-colors hover:text-white sm:px-3"
              >
                {d.mainSite}
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
            {langLink}
            {showWhatsapp && whatsappButton}
            {nav.length > 0 && menu}
          </div>
        )}
      </div>
    </header>
  );
}

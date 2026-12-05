import brand from "@/brand.config";
import { Logo } from "@/components/Logo";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { fill } from "@/lib/site";
import type { Lang } from "@/lib/site";

/**
 * Small footer: the logo and the demo notice. Light by default; with
 * `footer: "dark"` in brand.config.ts, dark like the header.
 */
export function Footer({ lang }: { lang: Lang }) {
  const name = brand.name[lang];
  const note = brand.demo ? fill(dictionary(lang).footer.demo, { brand: name }) : `© ${new Date().getFullYear()} ${name}`;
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

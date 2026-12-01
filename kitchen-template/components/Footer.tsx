import brand from "@/brand.config";
import { Logo } from "@/components/Logo";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { fill } from "@/lib/site";
import type { Lang } from "@/lib/site";

/** Small light footer: the logo for light backgrounds and the demo notice. */
export function Footer({ lang }: { lang: Lang }) {
  const name = brand.name[lang];
  return (
    <footer className="border-t border-line/30 bg-page">
      <div className={`${container} flex flex-col items-center gap-3 py-6 text-center sm:flex-row sm:justify-between sm:text-start`}>
        <Logo lang={lang} variant="onLight" height={{ mobile: 28, desktop: 28 }} className="h-7" loading="lazy" />
        <p className="text-xs text-muted">
          {brand.demo ? fill(dictionary(lang).footer.demo, { brand: name }) : `© ${new Date().getFullYear()} ${name}`}
        </p>
      </div>
    </footer>
  );
}

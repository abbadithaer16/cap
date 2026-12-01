import brand from "@/brand.config";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import type { Lang } from "@/lib/site";

/** "Brands we work with": names set as text (no third-party logos). */
export function Partners({ lang }: { lang: Lang }) {
  const names = brand.partners ?? [];
  if (names.length === 0) return null;
  return (
    <section aria-labelledby="partners-title" className="border-t border-line/30 bg-soft">
      <div className={`${container} py-8 text-center lg:py-10`}>
        {/* Letter-spacing only for Latin: it would break the joins between Arabic letters. */}
        <h2 id="partners-title" className={`font-bold text-muted ${lang === "ar" ? "text-sm" : "text-xs tracking-[0.14em] uppercase"}`}>
          {dictionary(lang).partners.title}
        </h2>
        <ul className="mx-auto mt-4 flex max-w-4xl flex-wrap items-center justify-center gap-x-7 gap-y-2 sm:gap-x-10 lg:grid lg:grid-cols-4 lg:gap-y-3">
          {names.map((n) => (
            <li
              key={n}
              lang="en"
              dir="ltr"
              className="text-[1.35rem] leading-tight font-semibold tracking-[0.08em] text-ink/75 uppercase sm:text-2xl"
              style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
            >
              {n}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

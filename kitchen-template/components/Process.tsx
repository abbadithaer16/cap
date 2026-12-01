import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import type { Lang } from "@/lib/site";

export function Process({ lang }: { lang: Lang }) {
  const { process } = dictionary(lang);
  return (
    <section id="process" aria-labelledby="process-title" className="border-t border-line/30 bg-soft">
      <div className={`${container} py-14 lg:py-24`}>
        <h2 id="process-title" className="text-3xl font-bold sm:text-4xl">
          {process.title}
        </h2>
        <ol className="mt-10 grid gap-0 lg:grid-cols-5 lg:gap-6">
          {process.steps.map((s, i) => (
            <li
              key={s.title}
              className="relative border-s-2 border-line/30 ps-6 pb-8 last:pb-0 lg:border-s-0 lg:border-t-2 lg:ps-0 lg:pt-6 lg:pb-0"
            >
              <span
                className="absolute -start-[7px] top-1 size-3 rounded-full border-2 border-soft bg-accent lg:start-0 lg:-top-[7px]"
                aria-hidden="true"
              />
              <span className="block font-display text-sm font-bold text-accent-ink tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-1 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

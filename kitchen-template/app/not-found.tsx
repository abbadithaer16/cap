import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { btn, container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { DEFAULT_LANG, dirOf, localePath } from "@/lib/site";

export default function NotFound() {
  const lang = DEFAULT_LANG;
  const d = dictionary(lang).notFound;
  return (
    <div lang={lang} dir={dirOf(lang)} className="lang-root flex min-h-dvh flex-col">
      <Header lang={lang} />
      <main id="main" className={`${container} flex-1 py-24 text-center`}>
        <h1 className="text-3xl font-bold">{d.title}</h1>
        <p className="mt-4 text-muted">{d.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={localePath(lang, "/")} className={btn.secondary}>
            {d.home}
          </a>
          <a href={localePath(lang, "/design/")} className={btn.primary}>
            {d.design}
          </a>
        </div>
      </main>
      <Footer lang={lang} />
    </div>
  );
}

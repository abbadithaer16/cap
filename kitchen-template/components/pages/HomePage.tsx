import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Location } from "@/components/Location";
import { Partners } from "@/components/Partners";
import { Process } from "@/components/Process";
import { Projects } from "@/components/Projects";
import { Services } from "@/components/Services";
import { dirOf } from "@/lib/site";
import type { Lang } from "@/lib/site";

export function HomePage({ lang }: { lang: Lang }) {
  return (
    <div lang={lang} dir={dirOf(lang)} className="lang-root">
      <Header lang={lang} switchPath="/" />
      <main id="main">
        <Hero lang={lang} />
        <Partners lang={lang} />
        <Projects lang={lang} />
        <Services lang={lang} />
        <Process lang={lang} />
        <Location lang={lang} />
      </main>
      <Footer lang={lang} />
    </div>
  );
}

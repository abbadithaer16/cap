import brand from "@/brand.config";
import { Header } from "@/components/Header";
import { KitchenConfigurator } from "@/components/kitchen-configurator/KitchenConfigurator";
import type { StartKitchen } from "@/components/kitchen-configurator/types";
import { dictionary } from "@/i18n";
import { catalogFor } from "@/kitchen.catalog";
import { picture } from "@/lib/assets";
import { dirOf, fill, whatsappIntro } from "@/lib/site";
import type { Lang } from "@/lib/site";

export function DesignPage({ lang }: { lang: Lang }) {
  const d = dictionary(lang);
  const logo = picture(brand.logo.onLight);
  const kitchens: StartKitchen[] = (brand.kitchens ?? []).flatMap((k) => {
    const photo = picture(k.photo);
    if (!photo) return [];
    return [{ id: k.id, title: k.title[lang], thumb: { src: photo.src, srcSet: photo.srcSet }, state: k.design, planner: k.planner }];
  });

  return (
    <div lang={lang} dir={dirOf(lang)} className="lang-root flex h-dvh flex-col overflow-hidden">
      <Header lang={lang} switchPath="/design/" compact />
      <main id="main" className="min-h-0 flex-1">
        <KitchenConfigurator
          className="h-full"
          config={catalogFor(lang, brand.planner?.hide)}
          whatsapp={{ number: brand.whatsapp.number, intro: whatsappIntro(lang), refPrefix: brand.whatsapp.refPrefix }}
          brand={{ name: brand.name[lang], logo: logo?.large }}
          dir={dirOf(lang)}
          kitchens={kitchens}
          footnote={brand.demo ? fill(d.footer.demo, { brand: brand.name[lang] }) : undefined}
        />
      </main>
    </div>
  );
}

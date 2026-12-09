import brand from "@/brand.config";
import type { KitchenConfiguratorProps } from "@/components/kitchen-configurator/KitchenConfigurator";
import type { StartKitchen } from "@/components/kitchen-configurator/types";
import { dictionary } from "@/i18n";
import { catalogFor } from "@/kitchen.catalog";
import { picture } from "@/lib/assets";
import type { BrandConfig } from "@/lib/brand-types";
import { dirOf, fill, whatsappIntro } from "@/lib/site";
import type { Lang } from "@/lib/site";

/** The brand's kitchens as "start from" choices for the 3D designer (those with a photo). */
export function startKitchens(lang: Lang): StartKitchen[] {
  return (brand.kitchens ?? []).flatMap((k) => {
    const photo = picture(k.photo);
    if (!photo) return [];
    return [
      {
        id: k.id,
        title: k.title[lang],
        thumb: { src: photo.src, srcSet: photo.srcSet },
        state: k.design,
        ...(k.shape ? { shape: k.shape } : {}),
        planner: k.planner,
      },
    ];
  });
}

/** The designer starts from the visitor's real measurements (brand.kitchen.realMeasurements, on by default). */
export const realMeasurements = (brand as BrandConfig).kitchen?.realMeasurements?.enabled !== false;

/** Everything the 3D designer needs from the brand, in one language. */
export function configuratorProps(lang: Lang): KitchenConfiguratorProps {
  const d = dictionary(lang);
  const logo = picture(brand.logo.onLight);
  return {
    config: { ...catalogFor(lang, brand.planner?.hide, { show: brand.planner?.show, catalog: brand.catalog }), realMeasurements },
    whatsapp: { number: brand.whatsapp.number, intro: whatsappIntro(lang), refPrefix: brand.whatsapp.refPrefix },
    brand: { name: brand.name[lang], logo: logo?.large },
    dir: dirOf(lang),
    kitchens: startKitchens(lang),
    footnote: brand.demo ? fill(d.footer.demo, { brand: brand.name[lang] }) : undefined,
    // With real measurements the send window always has the pictures step (photo, sketch, design).
    ...(brand.whatsapp.sendImage || realMeasurements ? { sendImage: { ...d.sendImage, shareHint: fill(d.sendImage.shareHint, { brand: brand.name[lang] }) } } : {}),
  };
}

/** Is the 3D designer on the home page (brand.home has "planner")? */
export const plannerOnHome = Boolean(brand.home?.includes("planner"));

/** Link that opens the designer with a kitchen loaded: on the home page, or on /design/. */
export function startHref(designPath: string, id: string) {
  return plannerOnHome ? `#start=${id}` : `${designPath}#start=${id}`;
}

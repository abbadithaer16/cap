import brand from "@/brand.config";
import type { Lang } from "@/lib/brand-types";

export type { Lang } from "@/lib/brand-types";

export const LANGS: readonly Lang[] = ["en", "ar"];
export const DEFAULT_LANG: Lang = brand.defaultLanguage;
/** Languages served under a prefix (/ar/…); the default language lives at the root. */
export const PREFIXED_LANGS: Lang[] = LANGS.filter((l) => l !== DEFAULT_LANG);

export function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value);
}

export const dirOf = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");
export const otherLang = (lang: Lang): Lang => (lang === "ar" ? "en" : "ar");

/** "/design/" in the default language, "/ar/design/" in the other one. */
export function localePath(lang: Lang, path = "/") {
  return lang === DEFAULT_LANG ? path : `/${lang}${path}`;
}

/** Brand values available to every text as {brand}, {tagline}, {city}. */
export function brandVars(lang: Lang) {
  return { brand: brand.name[lang], tagline: brand.tagline[lang], city: brand.city[lang] };
}

/** Replaces {key} placeholders. */
export function fill(text: string, vars: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function fullAddress(lang: Lang) {
  return `${brand.address[lang]}${lang === "ar" ? "، " : ", "}${brand.city[lang]}`;
}

export const mapsUrl =
  brand.mapsUrl ??
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${brand.address.en}, ${brand.city.en}`)}`;

export const whatsappDisplay = brand.whatsapp.display ?? `+${brand.whatsapp.number}`;

/** tel: link for the phone in the config (digits and a leading +). */
export const telLink = brand.phone ? `tel:${brand.phone.replace(/[^\d+]/g, "")}` : null;

/** Opening lines of every WhatsApp message from the site, in the page language. */
export const whatsappIntro = (lang: Lang) => brand.whatsapp.message[lang];

export function waLink(lang: Lang, extra?: string) {
  const text = extra ? `${whatsappIntro(lang)}\n${extra}` : whatsappIntro(lang);
  return `https://wa.me/${brand.whatsapp.number}?text=${encodeURIComponent(text)}`;
}

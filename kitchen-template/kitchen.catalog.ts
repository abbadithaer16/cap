/**
 * What the 3D designer offers: layouts, colours, worktops, handles, extras.
 * Shared by every brand. Labels are in both languages; `catalogFor(lang)`
 * returns the catalogue in one language for the configurator.
 */
import type { KitchenConfiguratorConfig } from "@/components/kitchen-configurator/types";
import type { Bilingual, BrandCatalog, Lang, Localized } from "@/lib/brand-types";
import { plannerFor } from "@/catalog";
import { dictionary } from "@/i18n";

type Catalog = Bilingual<Omit<KitchenConfiguratorConfig, "text" | "dimensions" | "planner">>;

const L = (en: string, ar: string): Localized => ({ en, ar });

export const catalog: Catalog = {
  layouts: [
    { id: "I", label: L("Single wall", "خط واحد"), hint: L("One wall", "جدار واحد") },
    { id: "L", label: L("L-shape", "زاوية L"), hint: L("Two walls", "جدارين") },
    { id: "U", label: L("U-shape", "حرف U"), hint: L("Three walls", "ثلاث جدران") },
  ],
  wallLength: { min: 200, max: 500, step: 10 },
  doorStyles: [
    { id: "flat", label: L("Flat", "سادة") },
    { id: "shaker", label: L("Shaker", "شيكر") },
  ],
  colorGroups: [
    {
      id: "whites",
      label: L("White & cream", "أبيض وكريمي"),
      colors: [
        { id: "snow-white", label: L("Snow white", "أبيض ثلجي"), kind: "paint", color: "#F7F7F5" },
        { id: "off-white", label: L("Off-white", "أوف وايت"), kind: "paint", color: "#EFEDE6" },
        { id: "ivory", label: L("Ivory", "عاجي"), kind: "paint", color: "#ECE4D3" },
        { id: "cream", label: L("Cream", "كريمي"), kind: "paint", color: "#E6DCC8" },
      ],
    },
    {
      id: "greys",
      label: L("Grey", "رمادي"),
      colors: [
        { id: "light-grey", label: L("Light grey", "رمادي فاتح"), kind: "paint", color: "#D4D5D3" },
        { id: "greige", label: L("Greige", "بيج رمادي"), kind: "paint", color: "#CBC3B8" },
        { id: "stone", label: L("Stone", "حجري"), kind: "paint", color: "#A9A59C" },
        { id: "lead-grey", label: L("Lead grey", "رصاصي"), kind: "paint", color: "#6E7173" },
        { id: "anthracite", label: L("Anthracite", "رمادي غامق"), kind: "paint", color: "#3A3D40" },
      ],
    },
    {
      id: "greens",
      label: L("Green", "أخضر"),
      colors: [
        { id: "sage", label: L("Sage", "سيج"), kind: "paint", color: "#9CAF94" },
        { id: "olive", label: L("Olive", "زيتي"), kind: "paint", color: "#6B7048" },
        { id: "dark-green", label: L("Dark green", "أخضر غامق"), kind: "paint", color: "#2F4A3A" },
      ],
    },
    {
      id: "blues",
      label: L("Blue", "أزرق"),
      colors: [
        { id: "navy", label: L("Navy", "كحلي"), kind: "paint", color: "#1F2A44" },
        { id: "petrol", label: L("Petrol", "بترولي"), kind: "paint", color: "#2E5E64" },
        { id: "grey-blue", label: L("Grey blue", "أزرق رمادي"), kind: "paint", color: "#7D93A6" },
      ],
    },
    {
      id: "earth",
      label: L("Beige & earth", "بيج وترابي"),
      colors: [
        { id: "beige", label: L("Beige", "بيج"), kind: "paint", color: "#D8C7AE" },
        { id: "taupe", label: L("Taupe", "توب"), kind: "paint", color: "#8E7F72" },
        { id: "terracotta", label: L("Terracotta", "تيراكوتا"), kind: "paint", color: "#B5654A" },
      ],
    },
    {
      id: "black",
      label: L("Black", "أسود"),
      colors: [{ id: "matte-black", label: L("Matte black", "أسود مطفي"), kind: "paint", color: "#1C1C1C" }],
    },
    {
      id: "wood",
      label: L("Wood", "خشب"),
      colors: [
        {
          id: "oak-natural",
          label: L("Natural oak", "بلوط طبيعي"),
          kind: "wood",
          color: "#C49A6C",
          wood: { base: "#C49A6C", dark: "#8E6640", light: "#DDB98C", grainScale: 70, seed: 11 },
        },
        {
          id: "oak-light",
          label: L("Light oak", "بلوط فاتح"),
          kind: "wood",
          color: "#DCC4A0",
          wood: { base: "#DCC4A0", dark: "#B0936B", light: "#EDDDC2", grainScale: 75, seed: 13 },
        },
        {
          id: "walnut",
          label: L("Walnut", "جوز"),
          kind: "wood",
          color: "#6B4A34",
          wood: { base: "#6B4A34", dark: "#3A2617", light: "#8E674A", grainScale: 60, seed: 29 },
        },
        {
          id: "grey-wood",
          label: L("Grey wood", "خشب رمادي"),
          kind: "wood",
          color: "#9C958B",
          wood: { base: "#9C958B", dark: "#6D675F", light: "#B8B2A8", grainScale: 85, seed: 41 },
        },
        {
          id: "teak",
          label: L("Teak", "ساج"),
          kind: "wood",
          color: "#A0683A",
          wood: { base: "#A0683A", dark: "#6A4020", light: "#C08452", grainScale: 50, seed: 53 },
        },
      ],
    },
  ],
  paintFinishes: [
    { id: "matte", label: L("Matte", "مطفي") },
    { id: "gloss", label: L("Gloss", "لامع") },
  ],
  worktops: [
    { id: "calacatta", label: L("White marble (Calacatta)", "رخام أبيض (كالاكاتا)"), kind: "marble", color: "#F4F2EE", accents: ["#8F8A83", "#B9A47F"], seed: 7, roughness: 0.16 },
    { id: "cream-gold-marble", label: L("Cream marble, gold veins", "رخام كريمي بعروق ذهبية"), kind: "marble", color: "#EFE7D8", accents: ["#B8914A", "#D3B77E"], seed: 47, roughness: 0.15 },
    { id: "black-marble", label: L("Black marble", "رخام أسود"), kind: "marble", color: "#1E1E20", accents: ["#D9D6D0", "#8E8B86"], seed: 43, roughness: 0.14 },
    { id: "grey-marble", label: L("Grey marble", "رخام رمادي"), kind: "marble", color: "#8E9091", accents: ["#ECEBE8", "#5F6162"], seed: 19, roughness: 0.18 },
    { id: "black-granite", label: L("Black granite", "جرانيت أسود"), kind: "granite", color: "#1D1E20", accents: ["#3A3B3E", "#56575B", "#2A2B2E", "#C9C9CC"], seed: 3, roughness: 0.2 },
    { id: "beige-granite", label: L("Beige granite", "جرانيت بيج"), kind: "granite", color: "#CDBFA6", accents: ["#8C7B63", "#E8DDC9", "#6B5B47", "#A99678"], seed: 5, roughness: 0.22 },
    { id: "white-quartz", label: L("White quartz", "كوارتز أبيض"), kind: "quartz", color: "#F1F0EC", accents: ["#D6D3CD", "#BDB9B2", "#FFFFFF"], seed: 23, roughness: 0.14 },
    { id: "concrete", label: L("Concrete", "كونكريت"), kind: "concrete", color: "#9D9B96", seed: 31, roughness: 0.5 },
    {
      id: "wood",
      label: L("Wood", "خشب"),
      kind: "wood",
      color: "#B88A5A",
      wood: { base: "#B88A5A", dark: "#7E5A36", light: "#D2A979", grainScale: 70, seed: 17 },
      roughness: 0.42,
    },
    { id: "terrazzo", label: L("Terrazzo", "تيرازو"), kind: "terrazzo", color: "#EDE9E2", accents: ["#B5654A", "#6E7173", "#D8C7AE", "#2F4A3A", "#C9A55C"], seed: 37, roughness: 0.22 },
  ],
  backsplashes: [
    { id: "same", label: L("Same as worktop", "نفس السطح"), kind: "same" },
    { id: "subway", label: L("White subway tiles", "بلاط أبيض مستطيل"), kind: "subway" },
    { id: "glass", label: L("Glass, cabinet colour", "زجاج بلون الخزائن"), kind: "glass" },
  ],
  handleTypes: [
    { id: "bar", label: L("Bar", "بار") },
    { id: "knob", label: L("Knob", "زر") },
    { id: "gola", label: L("Gola (hidden)", "جولا (مخفي)") },
  ],
  handleColors: [
    { id: "gold", label: L("Gold", "ذهبي"), color: "#C9A55C" },
    { id: "black", label: L("Black", "أسود"), color: "#1D1F21" },
    { id: "steel", label: L("Steel", "ستيل"), color: "#A7ABB0" },
    { id: "copper", label: L("Copper", "نحاسي"), color: "#B76E79" },
    { id: "bronze", label: L("Bronze", "برونزي"), color: "#8C6A43" },
  ],
  fridges: [
    { id: "steel", label: L("Steel side-by-side", "ستيل بابين") },
    { id: "integrated", label: L("Integrated", "مدمجة") },
    { id: "none", label: L("None", "بدون") },
  ],
  fridgePositions: [
    { id: "start", label: L("Start of wall", "بداية الجدار") },
    { id: "end", label: L("End of wall", "نهاية الجدار") },
  ],
  leds: [
    { id: "warm", label: L("Warm (3000K)", "دافئ (3000 كلفن)"), color: "#FFB46B" },
    { id: "white", label: L("White (4000K)", "أبيض (4000 كلفن)"), color: "#FFD1A3" },
    { id: "none", label: L("None", "بدون"), color: null },
  ],
  pendants: [
    { id: "black", label: L("Black", "أسود"), color: "#1D1F21", metal: false },
    { id: "brass", label: L("Brass", "نحاس أصفر"), color: "#B5913F", metal: true },
    { id: "none", label: L("None", "بدون"), color: null, metal: false },
  ],
  pendantShapes: [
    { id: "dome", label: L("Dome", "قبة") },
    { id: "cylinder", label: L("Cylinder", "أسطوانة") },
  ],
  seatings: [
    { id: "wood", label: L("Wood", "خشب") },
    { id: "metal", label: L("Black metal", "أسود معدني") },
    { id: "none", label: L("None", "بدون") },
  ],
  tableShapes: [
    { id: "rect", label: L("Rectangular", "مستطيلة") },
    { id: "round", label: L("Round", "مدوّرة") },
  ],
  wallPaints: [
    { id: "white", label: L("White", "أبيض"), color: "#EEEBE5" },
    { id: "beige", label: L("Beige", "بيج"), color: "#E4D8C4" },
    { id: "light-grey", label: L("Light grey", "رمادي فاتح"), color: "#D8D8D5" },
    { id: "light-green", label: L("Light green", "أخضر فاتح"), color: "#D2DCCA" },
  ],
  floors: [
    { id: "porcelain-light", label: L("Light porcelain", "بورسلان فاتح"), kind: "porcelain", color: "#E3DED5", line: "#C9C2B6" },
    { id: "porcelain-grey", label: L("Grey porcelain", "بورسلان رمادي"), kind: "porcelain", color: "#A8A8A5", line: "#8C8C89" },
    { id: "parquet", label: L("Wood parquet", "باركيه خشب"), kind: "parquet", color: "#B08458", line: "#6E4E30" },
  ],
  // One-tap looks, shown when the brand has no "kitchens" of its own.
  presets: [
    {
      id: "modern",
      label: L("Modern", "عصري"),
      state: {
        island: true,
        door: "flat",
        colors: { upper: "off-white", lower: "anthracite", island: "oak-natural" },
        paint: "matte",
        worktop: "white-quartz",
        backsplash: "same",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        fridgePosition: "end",
        led: "warm",
        pendant: "black",
        pendantShape: "cylinder",
        spots: true,
        night: false,
        seating: "metal",
        table: "rect",
        plants: true,
        props: true,
        wallPaint: "white",
        floor: "porcelain-light",
      },
    },
    {
      id: "classic",
      label: L("Classic sage", "كلاسيك سيج"),
      state: {
        island: true,
        door: "shaker",
        colors: { upper: "sage", lower: "sage", island: "sage" },
        paint: "matte",
        worktop: "calacatta",
        backsplash: "same",
        handle: "bar",
        handleColor: "gold",
        fridge: "steel",
        fridgePosition: "end",
        led: "warm",
        pendant: "black",
        pendantShape: "dome",
        spots: true,
        night: false,
        seating: "wood",
        table: "rect",
        plants: true,
        props: true,
        wallPaint: "white",
        floor: "porcelain-light",
      },
    },
    {
      id: "night-luxe",
      label: L("Night luxe", "ليلي فخم"),
      state: {
        island: true,
        door: "flat",
        colors: { upper: "walnut", lower: "walnut", island: "walnut" },
        paint: "matte",
        worktop: "black-granite",
        backsplash: "same",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        fridgePosition: "end",
        led: "warm",
        pendant: "brass",
        pendantShape: "cylinder",
        spots: true,
        night: true,
        seating: "metal",
        table: "round",
        plants: true,
        props: true,
        wallPaint: "beige",
        floor: "porcelain-grey",
      },
    },
  ],
  defaultState: {
    layout: "L",
    walls: [380, 300, 300],
    island: true,
    door: "flat",
    colors: { upper: "off-white", lower: "anthracite", island: "oak-natural" },
    paint: "matte",
    worktop: "white-quartz",
    backsplash: "same",
    handle: "gola",
    handleColor: "black",
    fridge: "integrated",
    fridgePosition: "end",
    led: "warm",
    pendant: "black",
    pendantShape: "cylinder",
    spots: true,
    night: false,
    seating: "metal",
    table: "rect",
    plants: true,
    props: true,
    wallPaint: "white",
    floor: "porcelain-light",
  },
  previewState: {
    layout: "L",
    walls: [380, 300, 300],
    island: true,
    door: "flat",
    colors: { upper: "off-white", lower: "anthracite", island: "oak-natural" },
    paint: "matte",
    worktop: "white-quartz",
    backsplash: "same",
    handle: "gola",
    handleColor: "black",
    fridge: "integrated",
    fridgePosition: "end",
    led: "warm",
    pendant: "black",
    pendantShape: "cylinder",
    spots: true,
    night: false,
    seating: "metal",
    table: "rect",
    plants: true,
    props: true,
    wallPaint: "white",
    floor: "porcelain-light",
  },
};

/** Replaces every { en, ar } label with the text in `lang`. */
function pickLang<T>(value: Bilingual<T>, lang: Lang): T {
  if (Array.isArray(value)) return value.map((v) => pickLang(v, lang)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = (k === "label" || k === "hint") && v && typeof v === "object" ? (v as Localized)[lang] : pickLang(v as never, lang);
    }
    return out as T;
  }
  return value as T;
}

/**
 * This catalogue with a brand's own lists (brand.catalog) in place of the
 * shared ones, and its `extra` options in front of the list they join.
 */
function withBrand(over: BrandCatalog | undefined): Catalog {
  if (!over) return catalog;
  const { defaultState, previewState, extra, ...lists } = over;
  const defined = Object.fromEntries(Object.entries(lists).filter(([, v]) => v !== undefined));
  const merged: Record<string, unknown> = { ...catalog, ...defined };
  for (const [key, more] of Object.entries(extra ?? {})) {
    if (more) merged[key] = [...(more as unknown[]), ...((merged[key] as unknown[] | undefined) ?? [])];
  }
  return {
    ...merged,
    defaultState: { ...catalog.defaultState, ...defaultState },
    previewState: { ...catalog.previewState, ...previewState },
  } as Catalog;
}

/**
 * The configurator config for one language: this catalogue (with the
 * brand's own lists, if any), the interface text and the cabinet planner
 * (catalog.ts) minus the options the brand hides, plus the opt-in ones it shows.
 */
export function catalogFor(
  lang: Lang,
  plannerHide: readonly string[] = [],
  brand: { show?: readonly string[]; catalog?: BrandCatalog } = {},
): KitchenConfiguratorConfig {
  return {
    ...pickLang<Omit<KitchenConfiguratorConfig, "text" | "dimensions" | "planner">>(withBrand(brand.catalog), lang),
    text: dictionary(lang).configurator,
    planner: plannerFor(lang, plannerHide, brand.show),
  };
}

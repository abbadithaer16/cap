/**
 * catalog.ts: everything the cabinet planner offers, shared by all brands.
 *
 * Cabinet types, standard widths, glass, sinks, appliances and accessories.
 * Every option has an English and an Arabic name. Appliances and
 * accessories are generic (no brand names).
 *
 * A brand hides options with `planner.hide` in brand.config.ts, using
 * "<group>.<id>" keys, for example:
 *   hide: ["base.drawer4", "glass.smoked", "hob.induction90", "accessory.bin", "width.45"]
 * Groups: width, base, wall, tall, appliance, hob, hood, fridge, glass,
 * frame, sink, sinkMaterial, tap, accessory.
 *
 * Options marked `optIn: true` are off unless a brand lists them in
 * `planner.show`, for example:
 *   show: ["glass.decorative", "glass.black", "frame.silver", "tall.glass"]
 *
 * Kitchen colours, worktops, handles and room options live in
 * kitchen.catalog.ts.
 */
import type { PlannerConfig } from "@/components/kitchen-configurator/types";
import type { Lang, Localized } from "@/lib/brand-types";

const L = (en: string, ar: string): Localized => ({ en, ar });

/** The planner options with names in both languages (labels are { en, ar }). */
export const plannerCatalog = {
  /** Standard cabinet widths, cm. */
  widths: [30, 40, 45, 60, 80, 90],
  /** Narrow pull-outs (bottles, spices), cm. */
  narrowWidths: [15, 20, 30],

  base: [
    { id: "door", label: L("One door", "باب واحد") },
    { id: "door2", label: L("Two doors", "بابين") },
    { id: "drawer2", label: L("2 drawers", "درجين") },
    { id: "drawer3", label: L("3 drawers", "3 أدراج") },
    { id: "drawer4", label: L("4 drawers", "4 أدراج") },
    { id: "open", label: L("Open shelf", "رف مفتوح") },
    { id: "sink", label: L("Sink unit", "خزانة المغسلة") },
    { id: "appliance", label: L("Appliance space", "مكان جهاز") },
  ],
  wall: [
    { id: "door", label: L("Door", "باب") },
    { id: "door2", label: L("Two doors", "بابين") },
    { id: "glass", label: L("Glass door", "باب زجاج") },
    { id: "open", label: L("Open shelf", "رف مفتوح") },
    { id: "lift", label: L("Lift-up door", "باب قلّاب") },
    { id: "appliance", label: L("Hood space", "مكان الشفاط") },
  ],
  tall: [
    { id: "pantry", label: L("Pantry", "خزانة مؤونة") },
    { id: "ovenTower", label: L("Oven 60 + microwave", "فرن 60 ومايكرويف") },
    { id: "glass", optIn: true, label: L("Glass display, lit", "خزانة زجاج بإضاءة") },
  ],

  /** Appliances for a base "appliance space"; the cabinet takes their width. */
  appliances: [
    { id: "oven", w: 60, label: L("Built-in oven 60, under the worktop", "فرن مدمج 60 تحت السطح") },
    { id: "cooker", w: 90, label: L("Freestanding cooker 90", "طباخ قائم 90") },
    { id: "dishwasher", w: 60, label: L("Built-in dishwasher 60", "غسالة صحون مدمجة 60") },
    { id: "microwave", w: 60, label: L("Built-in microwave", "مايكرويف مدمج") },
  ],
  hobs: [
    { id: "gas60", w: 60, type: "gas", label: L("Gas 60", "غاز 60") },
    { id: "gas90", w: 90, type: "gas", label: L("Gas 90", "غاز 90") },
    { id: "induction60", w: 60, type: "induction", label: L("Induction 60", "إنداكشن 60") },
    { id: "induction90", w: 90, type: "induction", label: L("Induction 90", "إنداكشن 90") },
  ],
  hoods: [
    { id: "chimney60", w: 60, label: L("Chimney hood 60", "شفاط مدخنة 60") },
    { id: "chimney90", w: 90, label: L("Chimney hood 90", "شفاط مدخنة 90") },
    { id: "hidden", label: L("Hidden in a cabinet", "مخفي داخل خزانة") },
    { id: "island", label: L("Island hood", "شفاط جزيرة") },
  ],
  fridges: [
    { id: "integrated", label: L("Integrated, in a tall cabinet", "مدمجة بخزانة طويلة") },
    { id: "freestanding", label: L("Freestanding, two doors", "قائمة ببابين") },
  ],

  glass: [
    { id: "clear", label: L("Clear", "شفاف") },
    { id: "frosted", label: L("Frosted", "مصنفر") },
    { id: "fluted", label: L("Fluted", "مضلّع") },
    { id: "smoked", label: L("Smoked", "مدخّن") },
    { id: "decorative", optIn: true, label: L("Decorative", "زجاج مزخرف") },
    { id: "black", optIn: true, label: L("Black smoked", "أسود مدخّن") },
  ],
  frames: [
    { id: "black", color: "#1C1C1C", label: L("Black", "أسود") },
    { id: "bronze", color: "#8C6A43", label: L("Bronze", "برونزي") },
    { id: "gold", color: "#C9A55C", label: L("Gold", "ذهبي") },
    { id: "silver", optIn: true, color: "#C3C7CB", label: L("Silver", "فضي") },
    { id: "champagne", optIn: true, color: "#C8B58F", label: L("Champagne", "شامبين") },
  ],

  sinks: [
    { id: "single60", w: 60, bowls: 1, label: L("Single bowl 60", "حوض واحد 60") },
    { id: "single80", w: 80, bowls: 1, label: L("Single bowl 80", "حوض واحد 80") },
    { id: "double100", w: 100, bowls: 2, label: L("Double bowl 100", "حوضين 100") },
    { id: "double120", w: 120, bowls: 2, label: L("Double bowl 120", "حوضين 120") },
  ],
  sinkMaterials: [
    { id: "steel", label: L("Stainless steel", "ستانلس ستيل") },
    { id: "granite", label: L("Black granite", "جرانيت أسود") },
  ],
  taps: [
    { id: "chrome", color: "#D7DBE0", label: L("Chrome", "كروم") },
    { id: "black", color: "#1D1F21", label: L("Black", "أسود") },
    { id: "gold", color: "#C9A55C", label: L("Gold", "ذهبي") },
  ],

  /** One accessory per cabinet. `on`: which cabinets take it; `widths`: the cabinet widths it needs. */
  accessories: [
    { id: "pantryPullout", on: ["pantry"], label: L("Pull-out pantry shelves", "أرفف مؤونة سحّابة") },
    { id: "bottle", on: ["base"], widths: [15, 20, 30], label: L("Bottle pull-out", "سحّاب زجاجات") },
    { id: "magicCorner", on: ["corner"], label: L("Magic corner (swing-out)", "زاوية دوّارة") },
    { id: "spice", on: ["base"], widths: [15, 20, 30], label: L("Spice pull-out", "سحّاب بهارات") },
    { id: "plateRack", on: ["wall"], label: L("Plate rack", "حامل صحون") },
    { id: "plateDrawer", on: ["drawers"], label: L("Plate organiser in a drawer", "منظّم صحون بالدرج") },
    { id: "cutlery", on: ["drawers"], label: L("Cutlery organiser", "منظّم ملاعق") },
    { id: "bin", on: ["base", "sink"], label: L("Pull-out bin", "سلة زبالة سحّابة") },
  ],
} as const;

type Catalog = typeof plannerCatalog;
type ListKey = Exclude<keyof Catalog, "widths" | "narrowWidths">;

/** "<group>.<id>" key used by `planner.hide` in brand.config.ts. */
const GROUP: Record<ListKey, string> = {
  base: "base",
  wall: "wall",
  tall: "tall",
  appliances: "appliance",
  hobs: "hob",
  hoods: "hood",
  fridges: "fridge",
  glass: "glass",
  frames: "frame",
  sinks: "sink",
  sinkMaterials: "sinkMaterial",
  taps: "tap",
  accessories: "accessory",
};

/** The option without its `optIn` mark (options that have none are returned as they are). */
function withoutOptIn<T extends { optIn?: boolean }>(o: T): T {
  if (!("optIn" in o)) return o;
  const { optIn: _optIn, ...rest } = o;
  return rest as T;
}

/**
 * The planner options in one language: without the ones the brand hides,
 * and with the opt-in ones only when the brand shows them.
 */
export function plannerFor(lang: Lang, hide: readonly string[] = [], show: readonly string[] = []): PlannerConfig {
  const hidden = new Set(hide);
  const shown = new Set(show);
  const pick = <T extends { id: string; label: Localized; optIn?: boolean }>(key: ListKey, list: readonly T[]) =>
    list
      .filter((o) => {
        const k = `${GROUP[key]}.${o.id}`;
        return !hidden.has(k) && (!o.optIn || shown.has(k));
      })
      .map((o) => ({ ...withoutOptIn(o), label: o.label[lang] }));
  const widths = (list: readonly number[]) => list.filter((w) => !hidden.has(`width.${w}`));
  const c = plannerCatalog;
  return {
    widths: widths(c.widths),
    narrowWidths: widths(c.narrowWidths),
    base: pick("base", c.base),
    wall: pick("wall", c.wall),
    tall: pick("tall", c.tall),
    appliances: pick("appliances", c.appliances),
    hobs: pick("hobs", c.hobs),
    hoods: pick("hoods", c.hoods),
    fridges: pick("fridges", c.fridges),
    glass: pick("glass", c.glass),
    frames: pick("frames", c.frames),
    sinks: pick("sinks", c.sinks),
    sinkMaterials: pick("sinkMaterials", c.sinkMaterials),
    taps: pick("taps", c.taps),
    accessories: pick("accessories", c.accessories).map((a) => ({
      ...a,
      on: [...a.on],
      widths: "widths" in a ? [...a.widths] : undefined,
    })),
  } as PlannerConfig;
}

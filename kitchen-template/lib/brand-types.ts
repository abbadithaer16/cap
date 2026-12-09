import type {
  KitchenConfiguratorConfig,
  KitchenShape,
  KitchenState,
  PlannerStyle,
} from "@/components/kitchen-configurator/types";
import type { Dictionary } from "@/i18n/en";

/** The two site languages. English is LTR, Arabic is RTL. */
export type Lang = "en" | "ar";

/** A text in both languages. */
export type Localized = Record<Lang, string>;

/** A configurator type with every `label` / `hint` in both languages. */
export type Bilingual<T> = T extends readonly (infer U)[]
  ? Bilingual<U>[]
  : T extends object
    ? { [K in keyof T]: K extends "label" | "hint" ? Localized : Bilingual<T[K]> }
    : T;

type DeepPartial<T> = T extends readonly unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

/** Sections of the home page, in the order given by `home`. */
export type HomeSection =
  | "hero"
  | "partners"
  | "projects"
  | "services"
  | "process"
  | "location"
  /** "Start from one of our kitchens" as cards; tapping one loads it in the planner below. */
  | "kitchens"
  /** The 3D designer itself, on the home page. */
  | "planner"
  /** Showrooms (from `showrooms`), opening hours, WhatsApp and email. */
  | "showrooms";

/**
 * The 3D designer's choices that a brand can replace with its own lists
 * (labels in both languages). Anything left out uses kitchen.catalog.ts.
 * Option ids must be ones the designer can draw (see the configurator types).
 */
export type BrandCatalog = Partial<
  Bilingual<
    Pick<
      KitchenConfiguratorConfig,
      | "doorStyles"
      | "colorGroups"
      | "paintFinishes"
      | "worktops"
      | "backsplashes"
      | "handleTypes"
      | "handleColors"
      | "islandTops"
      | "shelfColors"
      | "presets"
    >
  >
> & {
  /**
   * Options added in front of a list, the shared one or the brand's own
   * (e.g. two more worktops on top of the shared ones).
   */
  extra?: Partial<
    Bilingual<Pick<KitchenConfiguratorConfig, "colorGroups" | "worktops" | "backsplashes" | "handleTypes" | "handleColors" | "shelfColors">>
  >;
  /** First design in the configurator (merged over the shared default). */
  defaultState?: Partial<KitchenState>;
  /** Design of small previews. */
  previewState?: Partial<KitchenState>;
};

/** Shape of `brand.config.ts`. Paths start with "/" and point inside `public/`. */
export interface BrandConfig {
  name: Localized;
  tagline: Localized;
  /**
   * Logo files. If a file is missing, the brand name is shown as text in
   * its place, so a new brand works before its logo arrives.
   */
  logo: {
    /** For dark backgrounds (the header). Usually a transparent PNG with light text. */
    onDark?: string;
    /** For light backgrounds (footer, downloaded design image). */
    onLight?: string;
  };
  /** Square image (512 x 512 PNG) used for the favicon and the Apple touch icon. */
  icon?: string;
  /** Apple touch icon (180 x 180 PNG, no transparency), when it differs from `icon`. */
  appleIcon?: string;
  colors: {
    /** Main buttons (white text on it), active states, highlights. */
    accent: string;
    /** Main buttons on hover. */
    accentHover: string;
    /** Header and other dark surfaces. */
    dark: string;
    /** Page background. */
    light: string;
    /** Text colour. */
    ink: string;
    /**
     * Text on accent fills (buttons, active tabs), white by default. Set a
     * dark colour for a light accent such as gold.
     */
    onAccent?: string;
  };
  whatsapp: {
    /** International number, digits only, no "+" or leading zeros. */
    number: string;
    /** How the number is written on the page. Defaults to "+<number>". */
    display?: string;
    /** First lines of every WhatsApp message sent from the site. */
    message: Localized;
    /** Letters before the random reference number of a sent design, e.g. "AK" -> AK-4821. */
    refPrefix?: string;
    /**
     * Send window in two steps: the message, then the picture of the design
     * (the phone's share menu, or a download where files can't be shared).
     */
    sendImage?: boolean;
  };
  /** Phone number as written on the page, e.g. "+968 9786 5811" (the call link uses its digits). */
  phone?: string;
  /** More numbers for the footer, as written on the page, each with a call link. */
  phones?: string[];
  /** Social accounts in the footer (full profile links). */
  social?: { tiktok?: string; snapchat?: string };
  /** Google rating badge. Use real figures only. */
  rating?: { score: string; count: number; url: string };
  /** "Services": one line each, with a line icon. Empty or missing = section hidden. */
  services?: { icon: ServiceIcon; title: Localized; text?: Localized }[];
  /** "Brands we work with", shown as text. Empty or missing = strip hidden. */
  partners?: string[];
  /** Link-preview image (1200 x 630) inside `public/`. */
  ogImage?: string;
  /**
   * Cabinet planner: options to hide for this brand, as "<group>.<id>" keys
   * from catalog.ts, e.g. ["glass.smoked", "accessory.bin", "width.45"].
   * `show` turns on the opt-in options (marked `optIn` in catalog.ts),
   * e.g. ["glass.decorative", "frame.silver", "tall.glass"].
   */
  planner?: { hide?: string[]; show?: string[] };
  /** The 3D designer's colours, doors, handles… for this brand (see BrandCatalog). */
  catalog?: BrandCatalog;
  /**
   * The 3D designer's first step, "Your kitchen's measurements": the
   * visitor's real walls, ceiling, windows, doors and water / gas / fridge
   * points, the cabinets fitted to them, and the brand kitchens applied as
   * styles only. On unless `enabled: false`.
   */
  kitchen?: { realMeasurements?: { enabled?: boolean } };
  city: Localized;
  /** Street and area, without the city. */
  address: Localized;
  /** Google Maps link (rating badge and "Get directions"). Defaults to a search for the address and city. */
  mapsUrl?: string;
  /** Folder of project photos inside `public/`. Empty or missing = "Your projects here" placeholders. */
  gallery?: string;
  /**
   * "Start from one of our kitchens": project photos the visitor can tap in
   * the 3D designer to load the closest colours and materials. `design`
   * uses ids from kitchen.catalog.ts; anything left out keeps the visitor's
   * current choice (layout and wall lengths are never changed).
   */
  kitchens?: BrandKitchen[];
  defaultLanguage: Lang;
  /** Demo build: "Demo version for …" footer and <meta name="robots" content="noindex, nofollow">. */
  demo: boolean;
  /** Robots tag of a demo build: "noindex, nofollow" (default) or just "noindex". */
  demoRobots?: "noindex" | "noindex, nofollow";
  /** Shown under the logo in the hero, e.g. "Since 1982". */
  since?: Localized;
  /** The company's own website, linked from the header. */
  mainSite?: string;
  email?: string;
  /** Opening hours as written on the page. */
  hours?: Localized;
  /** Showrooms for the "showrooms" section. `mapsUrl` defaults to a Google Maps search for the address. */
  showrooms?: { name: Localized; address: Localized; mapsUrl?: string }[];
  /** Home page sections, top to bottom. Default: hero, partners, projects, services, process, location. */
  home?: HomeSection[];
  /**
   * Hero: "preview" (default) shows the tagline, two buttons, the rating and
   * a live 3D preview; "logo" shows the logo, `since`, the title and one button.
   */
  hero?: "preview" | "logo";
  /**
   * The "logo" hero: `dark` puts it on the dark colour with the onDark logo,
   * `tagline` adds the tagline and city under the logo, `whatsapp` a WhatsApp
   * button next to the main one. The Google rating shows under the buttons
   * when `rating` is set.
   */
  logoHero?: { dark?: boolean; tagline?: boolean; whatsapp?: boolean };
  /** Thin accent-coloured lines between the sections, header and footer (instead of grey ones). */
  accentLines?: boolean;
  /** "Start from this kitchen" under gallery photos: a text link (default) or a small outlined button. */
  galleryStart?: "link" | "button";
  /** Most gallery columns on large screens (default 5). */
  galleryColumns?: number;
  /** Header: nav links and WhatsApp button (both default true). */
  header?: { nav?: boolean; whatsapp?: boolean };
  /** Frames around the service icons: the accent colour (default) or a neutral grey. */
  iconFrames?: "accent" | "neutral";
  /** Footer background (default "light"). */
  footer?: "light" | "dark";
  /** Interface text to replace for this brand, by language (any key of i18n/en.ts). */
  copy?: { en?: DeepPartial<Dictionary>; ar?: DeepPartial<Dictionary> };
  /** Captions for gallery photos, by file name (otherwise the kitchen title, if one uses the photo). */
  galleryCaptions?: Record<string, Localized>;
  /**
   * Final address of the site, e.g. "https://example.com". Optional: only
   * needed for link previews (Open Graph image) and canonical URLs.
   */
  siteUrl?: string;
}

export interface BrandKitchen {
  /** Short id used in links, e.g. /design/#start=alman-03 */
  id: string;
  /** Photo inside `public/` (usually in the gallery folder). */
  photo: string;
  /** Other gallery photos of the same kitchen: they get its title and start link too. */
  morePhotos?: string[];
  title: Localized;
  /** One line about the kitchen, on the "kitchens" cards. */
  blurb?: Localized;
  design: Omit<Partial<KitchenState>, "layout" | "walls">;
  /** Layout and wall lengths to switch to. Without it, the visitor's layout and walls stay. */
  shape?: KitchenShape;
  /** Cabinet options from catalog.ts: glass uppers, hood, sink material and tap, tall cabinet. */
  planner?: PlannerStyle;
}

/** Line icons available for services (see components/Services.tsx). */
export type ServiceIcon =
  | "kitchen"
  | "wardrobe"
  | "vanity"
  | "living"
  | "appliance"
  | "design"
  | "laundry"
  | "entrance"
  | "window"
  | "door"
  | "facade"
  | "skylight"
  | "shutter"
  | "ironwork"
  | "accessories"
  | "airConditioning"
  | "aluminium"
  | "install";

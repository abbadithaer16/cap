import type { KitchenState, PlannerStyle } from "@/components/kitchen-configurator/types";

/** The two site languages. English is LTR, Arabic is RTL. */
export type Lang = "en" | "ar";

/** A text in both languages. */
export type Localized = Record<Lang, string>;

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
  };
  /** Phone number as written on the page, e.g. "+968 9786 5811" (the call link uses its digits). */
  phone?: string;
  /** Google rating badge. Use real figures only. */
  rating?: { score: string; count: number; url: string };
  /** "Services": one line each, with a line icon. Empty or missing = section hidden. */
  services?: { icon: ServiceIcon; title: Localized; text: Localized }[];
  /** "Brands we work with", shown as text. Empty or missing = strip hidden. */
  partners?: string[];
  /** Link-preview image (1200 x 630) inside `public/`. */
  ogImage?: string;
  /**
   * Cabinet planner: options to hide for this brand, as "<group>.<id>" keys
   * from catalog.ts, e.g. ["glass.smoked", "accessory.bin", "width.45"].
   */
  planner?: { hide?: string[] };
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
  title: Localized;
  design: Omit<Partial<KitchenState>, "layout" | "walls">;
  /** Cabinet options from catalog.ts: glass uppers, hood, sink material and tap, tall cabinet. */
  planner?: PlannerStyle;
}

/** Line icons available for services (see components/Services.tsx). */
export type ServiceIcon = "kitchen" | "wardrobe" | "vanity" | "living" | "appliance" | "design";

/**
 * brand.config.ts: the one file to edit for each kitchen company.
 *
 * Every name, colour, number, address and logo on the site is read from
 * here. To make a demo for another brand, put its files in
 * public/brands/<brand>/ and replace the values below (see README.md).
 *
 * Keep this file free of runtime imports (type imports only).
 */
import type { BrandConfig } from "./lib/brand-types";

const brand = {
  name: { en: "Alman Kitchens", ar: "مطابخ ألمان" },
  tagline: { en: "German customized kitchens", ar: "مطابخ ألمانية حسب الطلب" },

  logo: {
    onDark: "/brands/alman/logo-transparent.png",
    onLight: "/brands/alman/logo-on-light.png",
  },
  icon: "/brands/alman/favicon-512.png",

  // From the logo: orange accent, black and white base.
  colors: {
    accent: "#F5821F",
    accentHover: "#DB741F",
    dark: "#141414",
    light: "#FFFFFF",
    ink: "#141414",
  },

  whatsapp: {
    number: "96897865811",
    display: "+968 9786 5811",
    message: {
      en: "Hello Alman Kitchens, I'm interested in a kitchen.",
      ar: "مرحبا مطابخ ألمان، أبي أستفسر عن مطبخ.",
    },
  },

  city: { en: "Muscat", ar: "مسقط" },
  address: { en: "Al Nahda Street, Al Qurm", ar: "شارع النهضة، القرم" },

  gallery: "/brands/alman/gallery",

  // Closest match in the 3D designer for each project photo.
  kitchens: [
    {
      id: "alman-01",
      photo: "/brands/alman/gallery/alman-01-greige-black-marble.webp",
      title: { en: "Greige & black marble", ar: "بيج رمادي ورخام أسود" },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "greige", lower: "greige", island: "greige" },
        paint: "matte",
        worktop: "black-marble",
        backsplash: "same",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "light-grey",
        floor: "porcelain-grey",
      },
    },
    {
      id: "alman-02",
      photo: "/brands/alman/gallery/alman-02-charcoal-white-marble.webp",
      title: { en: "Charcoal & white marble", ar: "رمادي غامق ورخام أبيض" },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "beige", lower: "anthracite", island: "anthracite" },
        paint: "matte",
        worktop: "calacatta",
        backsplash: "same",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "white",
        floor: "porcelain-light",
      },
    },
    {
      id: "alman-03",
      photo: "/brands/alman/gallery/alman-03-navy-oak.webp",
      title: { en: "Navy & oak", ar: "كحلي وخشب بلوط" },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "oak-natural", lower: "navy", island: "navy" },
        paint: "matte",
        worktop: "white-quartz",
        backsplash: "same",
        handle: "gola",
        handleColor: "steel",
        fridge: "integrated",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "white",
        floor: "porcelain-light",
      },
    },
    {
      id: "alman-04",
      photo: "/brands/alman/gallery/alman-04-white-gold-glass.webp",
      title: { en: "White & gold", ar: "أبيض وذهبي" },
      design: {
        island: true,
        door: "flat",
        colors: { upper: "snow-white", lower: "snow-white", island: "snow-white" },
        paint: "matte",
        worktop: "cream-gold-marble",
        backsplash: "same",
        handle: "bar",
        handleColor: "gold",
        fridge: "integrated",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "white",
        floor: "porcelain-light",
      },
    },
    {
      id: "alman-05",
      photo: "/brands/alman/gallery/alman-05-oak-marble-island.webp",
      title: { en: "Oak & marble island", ar: "بلوط وجزيرة رخام" },
      design: {
        island: true,
        door: "flat",
        colors: { upper: "cream", lower: "oak-natural", island: "off-white" },
        paint: "matte",
        worktop: "calacatta",
        backsplash: "same",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "beige",
        floor: "porcelain-light",
      },
    },
  ],

  defaultLanguage: "en",
  demo: true,
  siteUrl: "",
} satisfies BrandConfig;

export default brand as BrandConfig;

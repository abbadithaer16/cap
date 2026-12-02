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
    refPrefix: "AK",
  },
  phone: "+968 9786 5811",

  city: { en: "Muscat", ar: "مسقط" },
  address: {
    en: "Sabco Shopping Centre, near Pizza Hut Building, Al Nahda Street, Al Qurm",
    ar: "مركز سابكو التجاري، قرب مبنى بيتزا هت، شارع النهضة، القرم",
  },
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Alman+Kitchens+Al+Nahda+Street+Muscat",

  rating: {
    score: "4.9",
    count: 25,
    url: "https://www.google.com/maps/search/?api=1&query=Alman+Kitchens+Al+Nahda+Street+Muscat",
  },

  services: [
    {
      icon: "kitchen",
      title: { en: "Kitchens", ar: "مطابخ" },
      text: { en: "Made-to-measure kitchens, designed around your space.", ar: "مطابخ على المقاس، مصمّمة حسب مساحتكم." },
    },
    {
      icon: "wardrobe",
      title: { en: "Wardrobes & Closets", ar: "كبتات وغرف ملابس" },
      text: { en: "Built-in wardrobes and walk-in closets.", ar: "كبتات ملابس مدمجة وغرف ملابس." },
    },
    {
      icon: "vanity",
      title: { en: "Bathroom Vanities", ar: "مغاسل الحمّامات" },
      text: { en: "Vanity units made to suit your bathroom.", ar: "وحدات مغاسل تناسب حمّامكم." },
    },
    {
      icon: "living",
      title: { en: "Living Furniture", ar: "أثاث الصالات" },
      text: { en: "TV units, shelving and storage for living rooms.", ar: "وحدات تلفزيون ورفوف وتخزين للصالات والمجالس." },
    },
    {
      icon: "appliance",
      title: { en: "Built-in Appliances", ar: "أجهزة مدمجة" },
      text: { en: "Built-in appliances, fitted with your kitchen.", ar: "أجهزة مدمجة تنركّب مع مطبخكم." },
    },
    {
      icon: "design",
      title: { en: "Interior Design", ar: "تصميم داخلي" },
      text: { en: "Help choosing layouts, materials and colours.", ar: "نساعدكم تختارون التوزيع والخامات والألوان." },
    },
  ],

  partners: ["Blum", "Hettich", "Electrolux", "Gorenje", "Ariston", "Candy", "Indesit", "Carysil"],

  ogImage: "/og.jpg",

  // Cabinet planner options to hide (keys from catalog.ts). Alman offers everything.
  planner: { hide: [] },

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
      // Black-framed smoked glass with light at the ends, like the lit black glass unit in the photo.
      planner: {
        glassUppers: { where: "ends", glass: { type: "smoked", frame: "black", led: true } },
        sink: { material: "granite", tap: "black" },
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
      planner: {
        glassUppers: { where: "ends", glass: { type: "fluted", frame: "bronze", led: true } },
        hood: "hidden",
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
      planner: {
        glassUppers: { where: "ends", glass: { type: "clear", frame: "black", led: true } },
        tall: "ovenTower",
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
      // Gold-framed glass uppers, as in the photo.
      planner: {
        glassUppers: { where: "main", glass: { type: "clear", frame: "gold", led: true } },
        sink: { tap: "gold" },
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
      planner: {
        hood: "hidden",
        sink: { tap: "black" },
      },
    },
  ],

  defaultLanguage: "en",
  demo: true,
  siteUrl: "",
} satisfies BrandConfig;

export default brand as BrandConfig;

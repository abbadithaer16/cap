/**
 * Al Wawan Aluminium & Metal Kitchens (Kuwait).
 *
 * Built with `npm run build:alwawan` (BRAND=alwawan), which uses this file
 * in place of the root brand.config.ts and writes the site to out-alwawan/.
 * Files: public/brands/alwawan/.
 *
 * Keep this file free of runtime imports (type imports only).
 */
import type { BrandConfig, Localized } from "../../lib/brand-types";

const L = (en: string, ar: string): Localized => ({ en, ar });

/** Google Maps search for an address. */
const maps = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

const brand = {
  name: L("Al Wawan Aluminium & Metal Kitchens", "شركة الواوان للألمنيوم والمطابخ المعدنية"),
  tagline: L("Aluminium & metal kitchens", "ألمنيوم ومطابخ معدنية"),
  since: L("Since 1982", "منذ عام 1982"),

  logo: {
    onDark: "/brands/alwawan/logo-circle.png",
    onLight: "/brands/alwawan/logo-circle.png",
  },
  icon: "/brands/alwawan/favicon-512.png",
  ogImage: "/brands/alwawan/og-image.jpg",

  // Dark grey header and footer, red only for buttons, active tabs and highlights.
  colors: {
    accent: "#D62E21",
    accentHover: "#B8261B",
    dark: "#2B2B2B",
    light: "#FFFFFF",
    ink: "#2B2B2B",
  },

  whatsapp: {
    number: "96555297297",
    display: "+965 5529 7297",
    message: {
      en: "Hello Al Wawan, I'd like to ask about a kitchen.",
      ar: "هلا الواوان، أبي أستفسر عن مطبخ.",
    },
    refPrefix: "AW",
  },
  email: "alwawanco82@gmail.com",
  hours: L("Daily 9 am – 9 pm", "يومياً 9 ص – 9 م"),
  mainSite: "https://www.alwawan.com/",

  city: L("Kuwait", "الكويت"),
  address: L(
    "Al Ghazali Street, next to Jarir Bookstore, Block 2, Street 33, Plot 365, Al Rai",
    "شارع الغزالي بجانب مكتبة جرير، قطعة 2، شارع 33، قسيمة 365، الري",
  ),
  showrooms: [
    {
      name: L("Al Rai main showroom", "معرض الري الرئيسي"),
      address: L(
        "Al Ghazali Street, next to Jarir Bookstore, Block 2, Street 33, Plot 365",
        "شارع الغزالي بجانب مكتبة جرير، قطعة 2، شارع 33، قسيمة 365",
      ),
      mapsUrl: maps("شارع الغزالي بجانب مكتبة جرير، قطعة 2، شارع 33، قسيمة 365، الري، الكويت"),
    },
    {
      name: L("Shuwaikh showroom", "معرض الشويخ"),
      address: L(
        "Shuwaikh Industrial 2, Block 1, Street 26, Plot 70, Shop 29",
        "الشويخ الصناعية 2، قطعة 1، شارع 26، قسيمة 70، محل 29",
      ),
      mapsUrl: maps("الشويخ الصناعية 2، قطعة 1، شارع 26، قسيمة 70، محل 29، الكويت"),
    },
  ],

  services: [
    { icon: "kitchen", title: L("Metal kitchens", "المطابخ المعدنية") },
    { icon: "laundry", title: L("Guest washbasins & laundry rooms", "مغاسل الضيوف وغرف الغسيل") },
    { icon: "entrance", title: L("Main entrance doors", "أبواب المداخل الرئيسية") },
    { icon: "window", title: L("Aluminium windows", "شبابيك ألمنيوم") },
    { icon: "door", title: L("Service doors", "أبواب الخدمة") },
    { icon: "facade", title: L("Glass facades", "واجهات زجاجية") },
    { icon: "skylight", title: L("Light wells", "مناور") },
    { icon: "shutter", title: L("Shutters", "الشتر") },
    { icon: "ironwork", title: L("Wrought iron", "الحديد المشغول") },
    { icon: "accessories", title: L("Kitchen accessories & marble", "إكسسوارات المطابخ والرخام") },
    { icon: "airConditioning", title: L("Appliances & central air conditioning", "الأجهزة والتكييف المركزي") },
  ],

  // No brands strip and no Google rating badge.
  partners: [],

  // Home page, top to bottom (the header and footer are always there).
  home: ["hero", "kitchens", "planner", "projects", "services", "showrooms"],
  hero: "logo",
  header: { nav: false, whatsapp: false },
  footer: "dark",
  iconFrames: "neutral",

  planner: {
    // Glass frames: black, silver and champagne.
    hide: ["frame.bronze", "frame.gold"],
    show: ["glass.decorative", "frame.silver", "frame.champagne", "tall.glass"],
  },

  catalog: {
    doorStyles: [
      { id: "flat", label: L("Flat", "مسطح") },
      { id: "classic", label: L("Classic", "كلاسيك") },
      { id: "frame", label: L("Aluminium frame + glass", "إطار ألمنيوم وزجاج") },
    ],
    colorGroups: [
      {
        id: "wood-look",
        label: L("Wood-look aluminium", "ألمنيوم خشبي"),
        colors: [
          {
            id: "alu-walnut",
            label: L("Wood-look aluminium, walnut", "ألمنيوم خشبي جوز"),
            kind: "wood",
            color: "#5E3F2B",
            wood: { base: "#5E3F2B", dark: "#2E1D12", light: "#86603F", grainScale: 55, seed: 61 },
          },
          {
            id: "alu-light-oak",
            label: L("Wood-look aluminium, light oak", "ألمنيوم خشبي بلوط فاتح"),
            kind: "wood",
            color: "#D9C09A",
            wood: { base: "#D9C09A", dark: "#AE9068", light: "#EBDAC0", grainScale: 75, seed: 67 },
          },
        ],
      },
      {
        id: "plain",
        label: L("Plain colours", "ألوان سادة"),
        colors: [
          { id: "gloss-white", label: L("Gloss white", "أبيض لامع"), kind: "paint", color: "#F6F6F4", finish: "gloss" },
          { id: "cream", label: L("Cream", "كريمي"), kind: "paint", color: "#E8DEC9" },
          { id: "warm-taupe", label: L("Warm beige-grey, matte", "بيج/رمادي دافئ مطفي"), kind: "paint", color: "#B7A797", finish: "matte" },
          { id: "light-grey", label: L("Light grey", "رمادي فاتح"), kind: "paint", color: "#D3D4D2" },
          { id: "matte-black", label: L("Matte black", "أسود مطفي"), kind: "paint", color: "#1E1E1F", finish: "matte" },
        ],
      },
      {
        id: "metallic",
        label: L("Metallic", "معدني"),
        colors: [{ id: "champagne", label: L("Champagne", "شامبين"), kind: "paint", color: "#C9B793", finish: "gloss", metallic: true }],
      },
    ],
    // Granite, marble and quartz.
    worktops: [
      { id: "beige-granite", label: L("Beige granite", "جرانيت بيج"), kind: "granite", color: "#CDBFA6", accents: ["#8C7B63", "#E8DDC9", "#6B5B47", "#A99678"], seed: 5, roughness: 0.22 },
      { id: "black-granite", label: L("Black granite", "جرانيت أسود"), kind: "granite", color: "#1D1E20", accents: ["#3A3B3E", "#56575B", "#2A2B2E", "#C9C9CC"], seed: 3, roughness: 0.2 },
      { id: "calacatta", label: L("White marble (Calacatta)", "رخام أبيض (كالاكاتا)"), kind: "marble", color: "#F4F2EE", accents: ["#8F8A83", "#B9A47F"], seed: 7, roughness: 0.16 },
      { id: "cream-gold-marble", label: L("Cream marble, gold veins", "رخام كريمي بعروق ذهبية"), kind: "marble", color: "#EFE7D8", accents: ["#B8914A", "#D3B77E"], seed: 47, roughness: 0.15 },
      { id: "grey-marble", label: L("Grey marble", "رخام رمادي"), kind: "marble", color: "#8E9091", accents: ["#ECEBE8", "#5F6162"], seed: 19, roughness: 0.18 },
      { id: "black-marble", label: L("Black marble", "رخام أسود"), kind: "marble", color: "#1E1E20", accents: ["#D9D6D0", "#8E8B86"], seed: 43, roughness: 0.14 },
      { id: "white-quartz", label: L("White quartz", "كوارتز أبيض"), kind: "quartz", color: "#F1F0EC", accents: ["#D6D3CD", "#BDB9B2", "#FFFFFF"], seed: 23, roughness: 0.14 },
    ],
    backsplashes: [
      { id: "same", label: L("Same as worktop", "نفس السطح"), kind: "same" },
      {
        id: "beige-stone",
        label: L("Light beige stone", "حجر بيج فاتح"),
        kind: "panel",
        surface: { kind: "quartz", color: "#E4D9C6", accents: ["#D2C4AC", "#EFE7DA", "#C7B79C"], seed: 71, roughness: 0.3 },
      },
      {
        id: "dark-wood",
        label: L("Dark wood", "خشب غامق"),
        kind: "panel",
        surface: {
          kind: "wood",
          color: "#4A3326",
          wood: { base: "#4A3326", dark: "#2A1B12", light: "#6A4A36", grainScale: 60, seed: 73 },
          roughness: 0.5,
        },
      },
      { id: "subway", label: L("White subway tiles", "بلاط أبيض مستطيل"), kind: "subway" },
      { id: "glass", label: L("Glass, cabinet colour", "زجاج بلون الخزائن"), kind: "glass" },
    ],
    handleTypes: [
      { id: "gola", label: L("Built-in aluminium pull", "مقبض ألمنيوم مدمج") },
      { id: "slim", label: L("Slim handle", "مقبض رفيع") },
      { id: "curved", label: L("Classic curved handle", "مقبض كلاسيك منحني") },
      { id: "push", label: L("No handle (push to open)", "بدون مقبض (اضغط وافتح)") },
    ],
    handleColors: [
      { id: "silver", label: L("Silver", "فضي"), color: "#C3C7CB" },
      { id: "black", label: L("Black", "أسود"), color: "#1D1F21" },
      { id: "champagne", label: L("Champagne", "شامبين"), color: "#C8B58F" },
    ],
    islandTops: [
      { id: "standard", label: L("Standard, 3 cm", "عادي 3 سم") },
      { id: "thick", label: L("Thick, 8 cm", "سميك 8 سم") },
    ],
    shelfColors: [
      {
        id: "dark-wood",
        label: L("Dark wood", "خشب غامق"),
        kind: "wood",
        color: "#4A3326",
        wood: { base: "#4A3326", dark: "#2A1B12", light: "#6A4A36", grainScale: 60, seed: 73 },
      },
      {
        id: "light-oak",
        label: L("Light oak", "بلوط فاتح"),
        kind: "wood",
        color: "#D9C09A",
        wood: { base: "#D9C09A", dark: "#AE9068", light: "#EBDAC0", grainScale: 75, seed: 67 },
      },
      { id: "black", label: L("Matte black", "أسود مطفي"), kind: "paint", color: "#1E1E1F", finish: "matte" },
    ],
    // First design: white gloss over warm beige-grey, built-in pulls.
    defaultState: {
      island: false,
      door: "flat",
      colors: { upper: "gloss-white", lower: "warm-taupe", island: "warm-taupe" },
      worktop: "white-quartz",
      backsplash: "same",
      handle: "gola",
      handleColor: "silver",
      pendant: "none",
      seating: "none",
    },
    previewState: {
      door: "flat",
      colors: { upper: "gloss-white", lower: "warm-taupe", island: "alu-walnut" },
      worktop: "white-quartz",
      backsplash: "same",
      handle: "gola",
      handleColor: "silver",
    },
  },

  gallery: "/brands/alwawan/gallery",
  galleryCaptions: {
    "alwawan-concord.webp": L("Concord | Classic luxury", "كونكورد | فخامة كلاسيكية"),
    "alwawan-orchid.webp": L("Orchid | Elegant details", "أوركيد | أناقة التفاصيل"),
    "alwawan-modern-island.webp": L("Centre island, calm fronts", "جزيرة وسطية وواجهات هادئة"),
  },

  // The kitchens on the catalogue pages, as close as the 3D designer gets.
  kitchens: [
    {
      id: "concord",
      photo: "/brands/alwawan/gallery/alwawan-concord.webp",
      title: L("Concord | Classic luxury", "كونكورد | فخامة كلاسيكية"),
      blurb: L("Dark walnut, classic doors and decorative glass.", "جوز غامق، واجهات كلاسيك وزجاج مزخرف."),
      shape: { layout: "U", walls: [460, 320, 320] },
      design: {
        island: false,
        door: "classic",
        colors: { upper: "alu-walnut", lower: "alu-walnut", island: "alu-walnut" },
        worktop: "beige-granite",
        backsplash: "beige-stone",
        handle: "curved",
        handleColor: "silver",
        fridge: "none",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "white",
        floor: "porcelain-light",
      },
      // Decorative glass in the upper doors at the ends of each wall.
      planner: {
        glassUppers: { where: "ends", glass: { type: "decorative", frame: "champagne", led: true } },
        tall: "pantry",
        sink: { material: "steel", tap: "chrome" },
      },
    },
    {
      id: "orchid",
      photo: "/brands/alwawan/gallery/alwawan-orchid.webp",
      title: L("Orchid | Elegant details", "أوركيد | أناقة التفاصيل"),
      blurb: L("White with dark wood touches and open shelves.", "أبيض مع لمسات خشب غامق ورفوف مفتوحة."),
      shape: { layout: "L", walls: [420, 320, 300] },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "gloss-white", lower: "gloss-white", island: "gloss-white" },
        worktop: "white-quartz",
        backsplash: "dark-wood",
        shelf: "dark-wood",
        handle: "gola",
        handleColor: "silver",
        fridge: "none",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "white",
        floor: "porcelain-light",
      },
      // Tall unit with the built-in microwave and oven; open dark-wood shelves at the free ends.
      planner: {
        tall: "ovenTower",
        openUppers: "exposed",
        sink: { material: "granite", tap: "black" },
      },
    },
    {
      id: "modern-island",
      photo: "/brands/alwawan/gallery/alwawan-modern-island.webp",
      title: L("Centre island | Calm fronts", "جزيرة وسطية | واجهات هادئة"),
      blurb: L("Warm beige-grey, no handles, a thick island top.", "بيج رمادي دافئ بدون مقابض، وجزيرة بسطح سميك."),
      shape: { layout: "I", walls: [480, 300, 300] },
      design: {
        island: true,
        islandTop: "thick",
        door: "flat",
        colors: { upper: "warm-taupe", lower: "warm-taupe", island: "warm-taupe" },
        worktop: "white-quartz",
        backsplash: "same",
        handle: "push",
        handleColor: "silver",
        fridge: "none",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        wallPaint: "white",
        floor: "porcelain-light",
      },
      // One tall black-framed smoked glass cabinet with light inside.
      planner: {
        tall: "glass",
        tallGlass: { type: "smoked", frame: "black", led: true },
        hood: "chimney60",
      },
    },
  ],

  copy: {
    ar: {
      meta: {
        title: "الواوان | صمّم مطبخك المعدني 3D",
        description:
          "صمّم مطبخك المعدني بنفسك وشوفه 3D: اختار الشكل والألوان والرخام والمقابض، وارسل التصميم للواوان على الواتساب.",
        designTitle: "صمّم مطبخك 3D",
        designDescription: "صمّم مطبخك بنفسك 3D: الشكل والمقاسات والواجهات والألوان والرخام والمقابض، وبعدين ارسل التصميم على الواتساب.",
        ogTitle: "الواوان | صمّم مطبخك المعدني 3D",
        ogDescription: "صمّم مطبخك بنفسك، غيّر الألوان والرخام والمقابض، وارسل التصميم للواوان على الواتساب.",
        ogImageAlt: "شعار الواوان مع واحد من مطابخها",
      },
      chatOnWhatsapp: "كلّمنا على الواتساب",
      hero: {
        title: "صمّم مطبخك بنفسك وشوفه قبل لا نفصّله",
        lead: "اختار الشكل والألوان والرخام، لف حول مطبخك 3D، وارسل التصميم لنا على الواتساب.",
        primaryCta: "ابدأ التصميم",
      },
      projects: {
        title: "من معارضنا",
        hint: "اضغط على الصورة عشان تكبر.",
        gallery: "صور من معارضنا",
      },
      footer: { demo: "نسخة تجريبية" },
      notFound: {
        text: "يمكن الرابط تغيّر. ارجع للرئيسية أو صمّم مطبخك الحين.",
      },
      configurator: {
        steps: { door: "الواجهات" },
        loading: "لحظة، قاعدين نجهّز مطبخك…",
        downloaded: "تحمّلت الصورة. ارفقها بمحادثة الواتساب.",
        send: "ارسل التصميم على الواتساب",
        attachHint: "نصيحة: حمّل الصورة من زر التحميل فوق العرض، وارفقها بالمحادثة.",
        handleColorHidden: "هالمقبض ما له لون ظاهر.",
        pendantsNeedIsland: "الثريات تطلع بس إذا فيه جزيرة.",
        sendDialog: {
          title: "ارسل تصميمك",
          submit: "افتح الواتساب",
        },
        planner: {
          tapHint: "اسحب عشان تلفّ · اضغط على أي خزانة عشان تعدّلها",
        },
      },
    },
    en: {
      meta: {
        title: "Al Wawan | Design your metal kitchen in 3D",
        description:
          "Design your metal kitchen yourself and see it in 3D: choose the layout, colours, marble and handles, and send the design to Al Wawan on WhatsApp.",
        ogTitle: "Al Wawan | Design your metal kitchen in 3D",
        ogDescription: "Design your kitchen yourself, change the colours, marble and handles, and send the design to Al Wawan on WhatsApp.",
        ogImageAlt: "Al Wawan logo with one of their kitchens",
      },
      hero: {
        title: "Design your kitchen yourself and see it before we build it",
        lead: "Choose the layout, colours and marble, walk around your kitchen in 3D, and send us the design on WhatsApp.",
        primaryCta: "Start designing",
      },
      projects: {
        title: "From our showrooms",
        gallery: "Photos from our showrooms",
      },
      footer: { demo: "Demo version" },
      configurator: {
        steps: { door: "Fronts" },
        send: "Send the design on WhatsApp",
        handleColorHidden: "This handle has no visible colour.",
      },
    },
  },

  defaultLanguage: "ar",
  demo: true,
  demoRobots: "noindex",
  siteUrl: "",
} satisfies BrandConfig;

export default brand as BrandConfig;

/**
 * Roa'a Kitchens, مطابخ رؤا (Jazan, Saudi Arabia).
 *
 * Built with `npm run build:roaa` (BRAND=roaa), which uses this file in
 * place of the root brand.config.ts and writes the site to out-roaa/.
 * Files: public/brands/roaa/. The gold logo is for dark backgrounds only,
 * so there is no `logo.onLight` (the downloaded design image has no logo).
 *
 * Keep this file free of runtime imports (type imports only).
 */
import type { BrandConfig, Localized } from "../../lib/brand-types";

const L = (en: string, ar: string): Localized => ({ en, ar });

const MAPS =
  "https://www.google.com/maps/search/?api=1&query=Roaa+Kitchens+Jazan&query_place_id=ChIJ1dhEyELjBxYRl63PMvrwvpk";

const brand = {
  name: L("Roa'a Kitchens", "مطابخ رؤا"),
  tagline: L("Innovative kitchens & wardrobes", "للمطابخ والخزانات المبتكرة"),

  logo: { onDark: "/brands/roaa/roaa-logo.png" },
  icon: "/brands/roaa/favicon-512.png",
  appleIcon: "/brands/roaa/apple-touch-icon.png",
  ogImage: "/brands/roaa/og-image.jpg",

  // Black and gold like their banners: near-black header, hero and footer,
  // gold for buttons, active tabs and thin lines, warm white content.
  colors: {
    accent: "#C9A35F",
    accentHover: "#E0BD80",
    dark: "#141210",
    light: "#F8F5F0",
    ink: "#141210",
    onAccent: "#141210",
  },
  accentLines: true,

  whatsapp: {
    number: "966538366007",
    display: "+966 53 836 6007",
    message: {
      en: "Hello Roa'a Kitchens, I'd like to ask about a kitchen.",
      ar: "السلام عليكم مطابخ رؤا، أبغى أستفسر عن مطبخ.",
    },
    refPrefix: "RK",
    sendImage: true,
  },
  // The numbers on their banner.
  phone: "0531964536",
  phones: ["0531964536", "0553397520", "0508074280"],
  social: {
    tiktok: "https://www.tiktok.com/@roaakitchens",
    snapchat: "https://www.snapchat.com/add/mtbkh_rw",
  },

  city: L("Jazan", "جيزان"),
  address: L("Airport Street", "شارع المطار"),
  mapsUrl: MAPS,
  rating: { score: "5.0", count: 265, url: MAPS },

  services: [
    {
      icon: "kitchen",
      title: L("Wooden kitchens", "مطابخ خشب"),
      text: L("Solid wood kitchens, modern or classic, made to your size.", "مطابخ خشب متينة، عصرية أو كلاسيك، على مقاس مطبخك."),
    },
    {
      icon: "aluminium",
      title: L("Aluminium kitchens", "مطابخ ألمنيوم"),
      text: L("Aluminium that stands up to heat and humidity, in wood-look and metal finishes.", "ألمنيوم يتحمّل الحرارة والرطوبة، بألوان خشبية ومعدنية."),
    },
    {
      icon: "wardrobe",
      title: L("Wardrobes & dressing rooms", "خزائن وغرف ملابس (دريسنج)"),
      text: L("Built-in wardrobes and dressing rooms, organised your way.", "خزائن مدمجة وغرف ملابس مرتّبة على ذوقك."),
    },
    {
      icon: "install",
      title: L("Design & installation", "تصميم وتركيب"),
      text: L("We design with you, measure, and install until it's ready.", "نصمّم معك، نقيس، ونركّب لين يصير جاهز."),
    },
  ],

  // No brands strip.
  partners: [],

  // Home page, top to bottom (the header and footer are always there).
  // The 3D designer is on /design/, with their kitchens in the strip above it.
  home: ["hero", "projects", "services", "location"],
  hero: "logo",
  logoHero: { dark: true, tagline: true, whatsapp: true },
  footer: "dark",
  galleryStart: "button",

  planner: {
    // Black smoked glass and the lit glass display cabinet, like their tall units.
    show: ["glass.black", "tall.glass"],
  },

  catalog: {
    colorGroups: [
      {
        id: "showroom",
        label: L("From our showroom", "من معرضنا"),
        colors: [
          {
            id: "grey-marble-gloss",
            label: L("Grey marble-look, high gloss", "رمادي رخامي لامع"),
            kind: "surface",
            color: "#A2A29F",
            finish: "gloss",
            surface: { kind: "marble", color: "#A2A29F", accents: ["#DEDDD9", "#757674"], seed: 89, roughness: 0.15 },
          },
          {
            id: "concrete",
            label: L("Concrete look", "خرسانة"),
            kind: "surface",
            color: "#8E8C87",
            surface: { kind: "concrete", color: "#8E8C87", seed: 79, roughness: 0.62 },
          },
          {
            id: "rust",
            label: L("Rust / aged copper look", "صدأ / نحاسي معتّق"),
            kind: "surface",
            color: "#6B5546",
            metallic: true,
            surface: { kind: "rust", color: "#6B5546", accents: ["#9A6A45", "#3E3129", "#8F8578", "#B07F52"], seed: 97, roughness: 0.55 },
          },
        ],
      },
      {
        id: "wood",
        label: L("Wood", "خشب"),
        colors: [
          {
            id: "walnut-warm",
            label: L("Warm walnut", "خشب جوز دافئ"),
            kind: "wood",
            color: "#7B5034",
            wood: { base: "#7B5034", dark: "#45291A", light: "#A57349", grainScale: 60, seed: 101 },
          },
          {
            id: "oak-grey",
            label: L("Light wood / grey oak", "خشب فاتح / بلوط رمادي"),
            kind: "wood",
            color: "#B8AD9E",
            wood: { base: "#B8AD9E", dark: "#8A7E6F", light: "#D5CCBF", grainScale: 80, seed: 103 },
          },
          {
            id: "oak-natural",
            label: L("Natural oak", "بلوط طبيعي"),
            kind: "wood",
            color: "#C49A6C",
            wood: { base: "#C49A6C", dark: "#8E6640", light: "#DDB98C", grainScale: 70, seed: 11 },
          },
        ],
      },
      {
        id: "plain",
        label: L("Plain colours", "ألوان سادة"),
        colors: [
          { id: "gloss-white", label: L("Gloss white", "أبيض لامع"), kind: "paint", color: "#F5F5F2", finish: "gloss" },
          { id: "matte-black", label: L("Matte black", "أسود مطفي"), kind: "paint", color: "#1C1C1C", finish: "matte" },
          { id: "off-white", label: L("Off-white", "أوف وايت"), kind: "paint", color: "#EFEDE6" },
          { id: "cream", label: L("Cream", "كريمي"), kind: "paint", color: "#E6DCC8" },
          { id: "greige", label: L("Greige", "بيج رمادي"), kind: "paint", color: "#CBC3B8" },
          { id: "light-grey", label: L("Light grey", "رمادي فاتح"), kind: "paint", color: "#D4D5D3" },
          { id: "anthracite", label: L("Anthracite", "رمادي غامق"), kind: "paint", color: "#3A3D40" },
          { id: "navy", label: L("Navy", "كحلي"), kind: "paint", color: "#1F2A44" },
          { id: "dark-green", label: L("Dark green", "أخضر غامق"), kind: "paint", color: "#2F4A3A" },
        ],
      },
      {
        id: "aluminium",
        label: L("Aluminium", "ألمنيوم"),
        colors: [
          {
            id: "alu-wood",
            label: L("Wood-look aluminium", "ألمنيوم خشبي"),
            kind: "wood",
            color: "#8A6446",
            wood: { base: "#8A6446", dark: "#4E3624", light: "#B08664", grainScale: 55, seed: 107 },
          },
          { id: "alu-grey", label: L("Grey aluminium", "ألمنيوم رمادي"), kind: "paint", color: "#8E9295", finish: "matte", metallic: true },
          { id: "alu-champagne", label: L("Champagne aluminium", "ألمنيوم شامبين"), kind: "paint", color: "#C9B793", finish: "gloss", metallic: true },
        ],
      },
    ],
    handleTypes: [
      { id: "curved", label: L("Curved black handle", "مقبض أسود منحني") },
      { id: "gola", label: L("Built-in black profile", "بروفايل أسود مدمج") },
      { id: "push", label: L("No handle", "بدون مقبض") },
    ],
    // All their handles are black: one colour, so there is no colour to choose.
    handleColors: [{ id: "black", label: L("Black", "أسود"), color: "#1D1F21" }],
    shelfColors: [
      { id: "black", label: L("Matte black", "أسود مطفي"), kind: "paint", color: "#1C1C1C", finish: "matte" },
      {
        id: "walnut-warm",
        label: L("Warm walnut", "خشب جوز دافئ"),
        kind: "wood",
        color: "#7B5034",
        wood: { base: "#7B5034", dark: "#45291A", light: "#A57349", grainScale: 60, seed: 101 },
      },
      {
        id: "oak-grey",
        label: L("Light wood / grey oak", "خشب فاتح / بلوط رمادي"),
        kind: "wood",
        color: "#B8AD9E",
        wood: { base: "#B8AD9E", dark: "#8A7E6F", light: "#D5CCBF", grainScale: 80, seed: 103 },
      },
    ],
    // Only roaa's own showroom kitchens: none of the template's sample presets.
    presets: [],
    // The shared worktops and backsplashes, with theirs in front.
    extra: {
      worktops: [
        { id: "black-stone", label: L("Matte black stone", "أسود حجري مطفي"), kind: "quartz", color: "#1E1D1C", accents: ["#2C2A28", "#3A3734", "#141312"], seed: 113, roughness: 0.55 },
        { id: "white-marble", label: L("White marble", "أبيض رخامي"), kind: "marble", color: "#F3F2EF", accents: ["#9C9B97", "#C4C2BD"], seed: 109, roughness: 0.12 },
      ],
      backsplashes: [
        {
          id: "concrete-panel",
          label: L("Concrete look", "خرسانة"),
          kind: "panel",
          surface: { kind: "concrete", color: "#8E8C87", seed: 83, roughness: 0.6 },
        },
      ],
    },
    // First design: light grey oak, a matte black island and black stone.
    defaultState: {
      layout: "L",
      walls: [400, 300, 300],
      island: true,
      door: "flat",
      colors: { upper: "oak-grey", lower: "oak-grey", island: "matte-black" },
      paint: "matte",
      worktop: "black-stone",
      backsplash: "same",
      handle: "gola",
      handleColor: "black",
      fridge: "integrated",
      fridgePosition: "end",
      led: "warm",
      pendant: "brass",
      pendantShape: "dome",
      spots: true,
      night: false,
      seating: "metal",
      table: "rect",
      wallPaint: "white",
      floor: "porcelain-light",
    },
    previewState: {
      door: "flat",
      colors: { upper: "oak-grey", lower: "oak-grey", island: "matte-black" },
      worktop: "black-stone",
      backsplash: "same",
      handle: "gola",
      handleColor: "black",
      pendant: "brass",
      pendantShape: "dome",
    },
  },

  gallery: "/brands/roaa/gallery",

  // Their showroom kitchens, as close as the 3D designer gets. "صمّم زيه"
  // under each photo opens the designer with the kitchen loaded.
  kitchens: [
    {
      id: "grey-lounge",
      photo: "/brands/roaa/gallery/roaa-grey-u-lounge.webp",
      title: L("Grey marble with a seating corner", "رمادي رخامي مع جلسة"),
      blurb: L("Grey marble-look gloss, white gloss uppers, curved black handles.", "رمادي رخامي لامع، علوي أبيض لامع، ومقابض سوداء منحنية."),
      shape: { layout: "U", walls: [420, 360, 300] },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "gloss-white", lower: "grey-marble-gloss", island: "grey-marble-gloss" },
        worktop: "white-marble",
        backsplash: "same",
        handle: "curved",
        handleColor: "black",
        fridge: "integrated",
        fridgePosition: "start",
        led: "white",
        pendant: "none",
        spots: true,
        night: false,
        seating: "wood",
        table: "rect",
        plants: true,
        props: true,
        wallPaint: "white",
        floor: "porcelain-light",
      },
      // A few black glass doors among the white uppers; tall unit with oven and microwave.
      planner: {
        glassUppers: { where: "ends", glass: { type: "black", frame: "black", led: true } },
        tall: "ovenTower",
        hood: "chimney60",
        sink: { material: "steel", tap: "black" },
      },
    },
    {
      id: "wood-concrete",
      photo: "/brands/roaa/gallery/roaa-wood-concrete.webp",
      title: L("Wood & concrete", "خشب وخرسانة"),
      blurb: L("Warm walnut, aged-metal uppers and a lit black glass display.", "خشب جوز دافئ، علوي معدني معتّق، وخزانة زجاج سوداء بإضاءة."),
      shape: { layout: "L", walls: [400, 320, 300] },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "rust", lower: "walnut-warm", island: "walnut-warm" },
        worktop: "black-stone",
        backsplash: "concrete-panel",
        handle: "gola",
        handleColor: "black",
        fridge: "none",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "metal",
        table: "round",
        plants: true,
        props: true,
        wallPaint: "beige",
        floor: "porcelain-light",
      },
      // Tall black smoked glass display with lit shelves; hood hidden in the uppers.
      planner: {
        tall: "glass",
        tallGlass: { type: "black", frame: "black", led: true },
        hood: "hidden",
        sink: { material: "granite", tap: "black" },
      },
    },
    {
      id: "white-black",
      photo: "/brands/roaa/gallery/roaa-white-black.webp",
      title: L("Gloss white with a black touch", "أبيض لامع بلمسة سوداء"),
      blurb: L("Handleless white gloss, black profiles, black worktop and shelves.", "أبيض لامع بدون مقابض، بروفايل أسود، وسطح ورفوف سوداء."),
      shape: { layout: "I", walls: [480, 300, 300] },
      design: {
        island: false,
        door: "flat",
        colors: { upper: "gloss-white", lower: "gloss-white", island: "gloss-white" },
        worktop: "black-stone",
        backsplash: "same",
        shelf: "black",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        fridgePosition: "end",
        led: "warm",
        pendant: "none",
        spots: true,
        night: false,
        seating: "none",
        plants: true,
        props: true,
        wallPaint: "white",
        floor: "porcelain-light",
      },
      // Open black shelves at the free end of the uppers; tall unit with the built-in oven.
      planner: {
        tall: "ovenTower",
        openUppers: "exposed",
        hood: "hidden",
        sink: { material: "granite", tap: "black" },
      },
    },
    {
      id: "black-island",
      photo: "/brands/roaa/gallery/roaa-black-island.webp",
      title: L("Black island", "جزيرة سوداء"),
      blurb: L("Light grey oak, a matte black island and lit black glass uppers.", "بلوط رمادي فاتح، جزيرة سوداء مطفية، وعلوي زجاج أسود بإضاءة."),
      shape: { layout: "L", walls: [420, 340, 300] },
      design: {
        island: true,
        door: "flat",
        colors: { upper: "oak-grey", lower: "oak-grey", island: "matte-black" },
        worktop: "black-stone",
        backsplash: "same",
        handle: "gola",
        handleColor: "black",
        fridge: "integrated",
        fridgePosition: "end",
        led: "warm",
        pendant: "brass",
        pendantShape: "dome",
        spots: true,
        night: false,
        seating: "none",
        plants: true,
        props: true,
        wallPaint: "white",
        floor: "porcelain-light",
      },
      planner: {
        glassUppers: { where: "ends", glass: { type: "black", frame: "black", led: true } },
        tall: "ovenTower",
        hood: "chimney60",
        sink: { material: "granite", tap: "black" },
      },
    },
  ],

  // Saudi dialect, short and warm. The name is always "مطابخ رؤا".
  copy: {
    ar: {
      closeMenu: "قفّل القائمة",
      nav: { design: "صمّم مطبخك", projects: "من معارضنا", services: "خدماتنا", contact: "موقعنا" },
      chatOnWhatsapp: "كلّمنا على الواتساب",
      meta: {
        title: "مطابخ رؤا | صمّم مطبخك 3D",
        description:
          "مطابخ رؤا في جيزان، للمطابخ والخزانات المبتكرة. صمّم مطبخك 3D: اختار الشكل والألوان والرخام، وأرسل التصميم لنا على الواتساب.",
        designTitle: "صمّم مطبخك 3D",
        designDescription:
          "صمّم مطبخك بنفسك 3D: الشكل والمقاسات والألوان والرخام والمقابض، وبعدها أرسل التصميم لمطابخ رؤا على الواتساب.",
        ogTitle: "مطابخ رؤا | صمّم مطبخك 3D",
        ogDescription: "اختار الشكل والألوان والرخام، لف حول مطبخك 3D، وأرسل التصميم لمطابخ رؤا على الواتساب.",
        ogImageAlt: "شعار مطابخ رؤا",
      },
      // The right-to-left mark after "Google" stops "Google · 265" from running left to right as one block.
      rating: "{score} ★ على Google\u200F · {count} تقييم",
      ratingLink: "تقييم {score} من 5 على Google من {count} تقييم، يفتح خرائط Google",
      hero: {
        title: "صمّم مطبخك بنفسك وشوفه قبل التنفيذ",
        lead: "اختار الشكل والألوان والرخام، لف حول مطبخك 3D، وأرسل التصميم لمطابخ رؤا على الواتساب.",
        primaryCta: "ابدأ التصميم",
        secondaryCta: "أرسل التصميم على الواتساب",
        visitMessage: "حاب أرسل لكم تصميم مطبخي.",
      },
      projects: {
        title: "من معارضنا",
        hint: "اضغط على الصورة عشان تكبّرها.",
        photoAlt: "مطبخ من معرض {brand}، رقم {n}",
        startFrom: "صمّم زيه",
        gallery: "صور من معارضنا",
        close: "قفّل",
      },
      contact: {
        title: "زورونا في جيزان",
        phone: "الجوال",
        directions: "افتح بالخريطة",
      },
      footer: { demo: "نسخة تجريبية" },
      notFound: {
        text: "يمكن الرابط تغيّر. ارجع للرئيسية أو صمّم مطبخك الحين.",
      },
      configurator: {
        loading: "لحظة، نجهّز مطبخك…",
        noWebgl: "جهازك ما يدعم العرض 3D. تقدر تختار وترسل التصميم عادي.",
        viewLabel: "عرض 3D للمطبخ: {summary}",
        wallPaint: "لون الجدران",
        handleColorHidden: "هالمقبض ما له لون ظاهر.",
        downloaded: "تحمّلت الصورة. أرفقها في محادثة الواتساب.",
        send: "أرسل التصميم على الواتساب",
        attachHint: "نصيحة: حمّل الصورة من زر التحميل فوق العرض، وأرفقها في محادثة الواتساب.",
        message: {
          area: "الحي / المنطقة",
          visitYes: "نعم، أبي زيارة قياس",
          wallPaint: "لون الجدران",
        },
        sendDialog: {
          title: "أرسل تصميمك",
          area: "الحي / المنطقة",
          visit: "أبي زيارة قياس",
          submit: "افتح الواتساب",
        },
        planner: {
          tapHint: "اسحب عشان تلفّ · اضغط على خزانة وعدّلها",
          close: "قفّل",
        },
        startTitle: "ابدأ من واحد من مطابخ معرضنا",
        startApplied: "تم تطبيق «{name}». عدّل اللي تبغاه.",
        measure: { styleTitle: "طبّق ستايل من مطابخ معرضنا" },
      },
    },
    en: {
      nav: { design: "Design your kitchen", projects: "Our showroom" },
      meta: {
        title: "Roa'a Kitchens | Design your kitchen in 3D",
        description:
          "Roa'a Kitchens in Jazan: innovative kitchens and wardrobes. Design your kitchen in 3D, choose the layout, colours and marble, and send the design to us on WhatsApp.",
        designDescription:
          "Design your kitchen yourself in 3D: layout, sizes, colours, marble and handles. Then send the design to Roa'a Kitchens on WhatsApp.",
        ogTitle: "Roa'a Kitchens | Design your kitchen in 3D",
        ogDescription: "Choose the layout, colours and marble, walk around your kitchen in 3D, and send the design to Roa'a Kitchens on WhatsApp.",
        ogImageAlt: "Roa'a Kitchens logo",
      },
      hero: {
        title: "Design your kitchen yourself and see it before it's made",
        lead: "Choose the layout, colours and marble, walk around your kitchen in 3D, and send the design to Roa'a Kitchens on WhatsApp.",
        primaryCta: "Start designing",
        secondaryCta: "Send the design on WhatsApp",
        visitMessage: "I'd like to send you my kitchen design.",
      },
      projects: {
        title: "From our showroom",
        photoAlt: "{brand} showroom kitchen {n}",
        startFrom: "Design one like this",
        gallery: "Photos from our showroom",
      },
      contact: { title: "Visit us in Jazan", phone: "Mobile", directions: "Open in Maps" },
      footer: { demo: "Demo version" },
      configurator: {
        send: "Send the design on WhatsApp",
        handleColorHidden: "This handle has no visible colour.",
        message: { area: "District / area" },
        sendDialog: { area: "District / area" },
        startTitle: "Start from one of our showroom kitchens",
        measure: { styleTitle: "Apply a style from our showroom" },
      },
    },
  },

  defaultLanguage: "ar",
  demo: true,
  demoRobots: "noindex",
  siteUrl: "https://roaakitchens.netlify.app",
} satisfies BrandConfig;

export default brand as BrandConfig;

# kitchen-template

Demo website for a kitchen company, in English (LTR) and Arabic (RTL, simple
Gulf dialect), with a 3D kitchen designer that sends the visitor's design on
WhatsApp. Next.js App Router, TypeScript, Tailwind CSS 4, static export to
`out/`.

Default brand: **Alman Kitchens** (Muscat), in `brand.config.ts`.
Other brands live in `brands/<id>/brand.config.ts` (now: **Al Wawan
Aluminium & Metal Kitchens**, Kuwait, in `brands/alwawan/`, and **Roa'a
Kitchens / مطابخ رؤا**, Jazan, in `brands/roaa/`).

## Commands

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static site in out/ (no server needed)
npm run deploy-zip   # out/ -> site-deploy.zip (index.html at the root)

npm run build:alwawan                 # Al Wawan in out-alwawan/
npm run dev:alwawan                   # Al Wawan at http://localhost:3000
BRAND=alwawan npm run deploy-zip      # out-alwawan/ -> alwawan-deploy.zip

npm run build:roaa                    # Roa'a Kitchens in out-roaa/
npm run dev:roaa                      # Roa'a Kitchens at http://localhost:3000
BRAND=roaa npm run deploy-zip         # out-roaa/ -> roaa-deploy.zip
```

`npm run build` and `npm run dev` first run `scripts/optimize-images.mjs`,
which writes light WebP copies of the brand images to `public/_img/`
(gitignored). Deploy by dragging `out/` (or the zip) onto Netlify Drop, or
point any static host at `out/`.

## A new brand in one step

Edit **`brand.config.ts`**: name (en/ar), tagline, logo paths, colours,
WhatsApp number, message and reference prefix, phone, city and address,
default language, and optionally the Google rating, services, partner
brands, project photos, "start from" kitchens and the link-preview image.
Nothing else in the code names the brand. Use real figures only for the
rating; leave a field out to hide its section.

Put the brand's files in the folder the config points to, e.g.
`public/brands/<brand>/`:

| File | Used for | If missing |
|---|---|---|
| `logo.onDark` (transparent PNG, light artwork) | dark header | brand name in an elegant typeface |
| `logo.onLight` (dark artwork) | footer, downloaded design image | brand name as text / no logo on the image |
| `icon` (512 x 512 PNG) | favicon and Apple touch icon | browser default |
| `gallery/` photos | "Our Projects" (sorted by file name) | "Your projects here" placeholders |
| `ogImage` (1200 x 630 JPG) | link previews on WhatsApp and social apps | no preview image |

Make the preview image with
`node scripts/make-og.mjs <logo for dark backgrounds> <photo> "<accent>" public/og.jpg`.

Then run `npm run build`.

## Several brands in one folder

`BRAND=<id> npm run build` builds `brands/<id>/brand.config.ts` instead of
`brand.config.ts` (same code, same options) into `out-<id>/`; `out/` and the
default brand are left alone. Each export keeps only its own brand's files
from `public/brands/` (`scripts/finish-build.mjs`). Add a shortcut like
`"build:<id>": "BRAND=<id> npm run build"` to package.json.

Options a brand can add on top of the ones above (all optional, see
`lib/brand-types.ts`):

- `home`: the home page sections and their order, including `kitchens`
  (cards that load a kitchen in the designer), `planner` (the 3D designer on
  the home page) and `showrooms` (several addresses with map links, `hours`,
  WhatsApp and `email`).
- `hero: "logo"` (logo, `since`, title and one button), `header` (hide the
  nav or WhatsApp button), `mainSite` (header link), `footer: "dark"`,
  `iconFrames: "neutral"`.
- `copy`: the brand's own wording for any interface text, per language.
- `catalog`: the designer's door styles, colours, worktops, backsplashes,
  handles, island tops and open-shelf colours for this brand.
- `planner.show`: opt-in planner options from `catalog.ts`, e.g. decorative
  glass, silver/champagne frames, a lit glass tall cabinet.
- `kitchens[].shape` (layout and wall lengths) and `blurb`; `galleryCaptions`.
- `demoRobots: "noindex"` for a demo that should only carry `noindex`.
- `catalog.extra`: colours, worktops, backsplashes, handles or shelf colours
  added in front of the shared lists (the shared ones stay). Door colours can
  be `kind: "surface"` (a marble, concrete or rust look drawn like a worktop,
  optionally gloss or metallic).
- `logoHero`: for `hero: "logo"`, a dark hero (`dark`), the tagline under the
  logo (`tagline`) and a second WhatsApp button (`whatsapp`); the rating
  badge shows when `rating` is set.
- `colors.onAccent`: text colour on accent buttons when white is too light
  (e.g. dark text on gold); `accentLines`: thin accent lines between sections.
- `phones` (several numbers) and `social` (`tiktok`, `snapchat`): shown in a
  dark footer; `appleIcon`: a 180 x 180 Apple touch icon.
- `galleryStart: "button"`: the gallery's "start from this kitchen" link as a
  small button.
- `kitchens[].morePhotos`: other gallery photos of the same kitchen (they get
  its title and start link); `galleryColumns`: most gallery columns on large
  screens (default 5).
- `whatsapp.sendImage`: the send window in two steps, the message and then
  the picture of the design (3D view with the options and the reference
  number). A WhatsApp link carries text only, so the picture goes through the
  phone's share menu (the chat just opened comes first), or is saved to attach
  where a device can't share files.
- `kitchen.realMeasurements.enabled` (on by default; `false` turns it off):
  the designer starts with "Your kitchen's measurements": shape (one wall, L,
  U, parallel, with or without an island), every wall in cm, the ceiling,
  windows and doors, and the water / gas / fridge points, with a live top-view
  sketch. Cabinets are fitted to each wall exactly (standard widths plus
  fillers), with corner units, nothing in front of doors or windows, the sink
  at the water point (or under a window), the hob and hood at the gas point
  and the tall units up to the ceiling. Brand kitchens become styles that
  keep the visitor's sizes. The send window adds "attach a photo of your
  kitchen" and shares the photo, the sketch and the 3D picture; the message
  lists every size and a link that opens the same design (`#d=...`).

## Where things are

| Path | What |
|---|---|
| `brand.config.ts` | Everything about the brand (see above). |
| `brands/<id>/brand.config.ts` | Other brands, built with `BRAND=<id>` (see above). |
| `kitchen.catalog.ts` | What the 3D designer offers (layouts, colours, worktops, handles, extras), with labels in both languages. Shared by all brands; a brand can replace lists with `catalog`. |
| `i18n/en.ts`, `i18n/ar.ts` | Every interface text. `{brand}`, `{tagline}`, `{city}` are filled in from the config. |
| `app/` | Routes: `/` and `/design/` in the default language, `/ar/…` (or `/en/…`) for the other one. |
| `components/` | Page sections. `components/kitchen-configurator/` is the 3D designer (see its README). |
| `lib/site.ts` | Language paths, WhatsApp links, address helpers. |
| `lib/assets.ts` | Finds logo and gallery files at build time (missing file = text fallback). |
| `public/configurator/` | A render of the 3D designer, shown in the hero until the live 3D loads. |

## How it behaves

- **Languages**: the button in the header switches between English and
  العربية on the same page. The 3D design is kept when switching.
- **WhatsApp**: "Send my design on WhatsApp" opens a small window with
  optional name, area and "I'd like a measurement visit", then opens a chat
  with the number in the config. The message starts with a reference such as
  AK-4821, then the config's message, the visitor's details and every
  choice on its own line: layout, wall lengths, island, door, colours and
  finish, worktop, backsplash, handles, fridge, lighting, seating, plants,
  wall paint and floor. In Arabic, the window and the message are Arabic.
- **3D camera**: the kitchen fills about 80% of the view, and the camera
  re-frames smoothly when the layout or sizes change or a kitchen is chosen.
- **Start from one of our kitchens**: the strip above the 3D view (and the
  "Start from this kitchen" links under each project photo) loads the
  closest colours and materials for that photo. Layout and wall lengths are
  kept; everything can be changed afterwards.
- **Demo mode** (`demo: true`): "Demo version for <brand>" in the footer and
  `<meta name="robots" content="noindex, nofollow">` on every page.
  `robots.txt` still allows crawling so search engines can see the tag.
- **Link previews**: Open Graph and Twitter tags on every page, in the page
  language. Set `siteUrl` to the final address so the preview image URL is
  absolute (WhatsApp needs the full URL); until then it is `/og.jpg`.

## Notes

- Headings in Arabic use a 14 KB subset of Noto Kufi Arabic
  (`scripts/make-kufi-subset.sh`); body text uses Almarai (Arabic) and
  Manrope (Latin). All fonts are self-hosted, OFL licences in `app/fonts/`.
- The 3D view loads only on the design page, or on the home page after the
  page is idle (never with reduced motion, Save-Data or on weak devices; the
  render stays instead).

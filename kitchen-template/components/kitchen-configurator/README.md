# kitchen-configurator

A reusable 3D kitchen configurator (React Three Fiber) driven by one config
object. Everything is procedural: three.js geometry and CanvasTextures. No
3D models, HDR files, image textures or CDN requests. Copy this folder into
another Next.js + Tailwind site to reuse it.

## Use

```tsx
// Full configurator page
import { KitchenConfigurator } from "@/components/kitchen-configurator/KitchenConfigurator";

<KitchenConfigurator
  className="h-full"
  config={catalogFor(lang)}                  // KitchenConfiguratorConfig, text included
  whatsapp={{ number: "<digits only>", intro: "Hello, I'm interested in a kitchen." }}
  brand={{ name: "Company name", logo: "/path/to/logo-on-light.webp" }}
  dir="ltr"                                  // "rtl" for Arabic
  kitchens={[]}                              // optional "Start from one of our kitchens"
  footnote="Demo version for …"              // optional line under the 3D view
/>

// Small landing-page preview: shows `poster` first, loads 3D after idle
import { KitchenPreview } from "@/components/kitchen-configurator/KitchenPreview";

<KitchenPreview config={catalogFor(lang)} poster={<img … />} />
```

Import from the individual files (as above) rather than `index.ts` in pages
that must stay light, so bundlers never pull in the configurator by accident.

## Config (each client's catalogue)

`types.ts` documents every field. All colours, materials and options are data
(this site keeps them in `kitchen.catalog.ts`, with labels in both languages):

| Field | What it is |
|---|---|
| `layouts`, `wallLength`, `doorStyles` | I / L / U, slider range (cm), flat / shaker |
| `colorGroups` | Grouped cabinet colours. `kind: "paint"` with a hex, or `kind: "wood"` with `wood: { base, dark, light, grainScale, seed }` for procedural grain |
| `paintFinishes` | matte / gloss (gloss = clear-coated physical material; wood stays satin) |
| `worktops` | `kind` marble / granite / quartz / concrete / wood / terrazzo, base `color`, `accents` (veins, speckles, chips), `seed`, `roughness` |
| `backsplashes` | `same` (worktop), `subway` (white tiles), `glass` (back-painted, lower cabinet colour) |
| `handleTypes`, `handleColors` | bar / knob / gola, metal colours |
| `fridges`, `fridgePositions` | stainless side-by-side (90 x 180) / integrated / none, at the start or end of the main wall |
| `leds`, `pendants`, `pendantShapes` | LED strip colour (or none), pendant shade colour (or none), dome / cylinder |
| `seatings`, `tableShapes` | stool and chair style, dining table shape (used when there is no island) |
| `wallPaints`, `floors` | room paint, porcelain or parquet floors |
| `presets` | one-tap looks; each sets every option |
| `defaultState`, `previewState` | the first view in the configurator and in the preview |
| `dimensions`, `text` | optional proportions (cm); every interface string (required, one language) |

## How it works

| File | Role |
|---|---|
| `plan.ts` | Builds the kitchen in cm from real proportions (base 87 / 60 deep on a 10 cm plinth, 3 cm worktop, wall units 70 / 35 from 145 cm, 220 cm tall unit, ~60 cm modules with fillers). Fridge slot on the main wall with the modules laid out around it, blind corners, sink, hob with oven and hood, island (fronts towards the kitchen and a 25 cm overhang when there are stools), LED strips and their light washes, room walls with a window, ceiling. Merges everything into one geometry per material and returns anchor points for the extras. |
| `fit.ts` | Island and fridge fit checks, free of three.js so the UI bundle stays small. |
| `extras.ts` | Low-poly stools, chairs, tables, pendants, spots, plants and props. |
| `textures.ts` | CanvasTextures: wood, marble, granite, quartz, concrete, terrazzo, subway tiles, porcelain and parquet floors, brushed steel, light ramps. |
| `materials.ts` | Materials in small groups; old ones are disposed after the new ones render, so shader programs are reused. |
| `KitchenCanvas.tsx` | The scene: ACES tone mapping, Lightformer environment, window light (1024 shadow map on desktop only), ContactShadows, night mode (600 ms fade of fixed lights, emissive LEDs, pendants and spots), instanced stools / chairs / pendants / spots / leaves, camera framing with a one-time 2.5 s intro glide, FPS probe, PNG snapshot. |
| `KitchenConfigurator.tsx`, `Steps.tsx` | Six steps (bottom sheet on phones, side panel on desktop), "start from one of our kitchens" strip (or presets), night and download buttons, WhatsApp. The design is kept in sessionStorage, so it survives a reload or a language switch. `#start=<kitchen id>` in the URL loads a kitchen. |
| `message.ts`, `snapshot.ts` | WhatsApp message (every choice, one per line) and the summary strip on the downloaded image. |
| `device.ts` | Reduced motion, weak-device and WebGL checks. |

## Performance

- `frameloop="demand"`: frames render only on change or interaction.
- DPR capped at 1.5, 1.25 on weak devices.
- Weak device = 4 or fewer CPU cores, < 4 GB memory, Save-Data or 2G/3G,
  or under 30 fps in the first two seconds. Weak devices and phones get no
  shadow map (ContactShadows stay); weak devices also get simpler plants.
- `?quality=high` or `?quality=low` in the URL forces a level.
- The light count never changes (night lights sit at intensity 0 by day), so
  toggling options never recompiles shaders.

## Requirements in the host site

- `three`, `@react-three/fiber`, `@react-three/drei`, `lucide-react`.
- Tailwind theme colours `accent`, `accent-hover`, `accent-ink`, `ink`,
  `page`, `line`, `muted`, a `font-display` family, and the `.range` slider
  styles (see `app/globals.css` in this site).
- CSS variables `--font-display`, `--font-sans`, `--brand-light`,
  `--brand-ink` and `--brand-accent`, read for the downloaded image.

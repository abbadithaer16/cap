/**
 * Materials, built in small groups so one change (say, the handle colour)
 * only replaces the materials it affects. Old materials are disposed a
 * moment after the new ones have rendered, so three.js keeps reusing the
 * compiled shader programs instead of recompiling them (a visible hitch on
 * phones).
 */
import { AdditiveBlending, Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import type { Material } from "three";

import type { MatKey } from "./plan";
import { brushedTexture, decorGlassAlpha, flutedTexture, graniteSinkTexture, rampTexture, subwayTexture, woodTexture, worktopTexture } from "./textures";
import type { BacksplashOption, CabinetColor, HandleColorOption, PaintFinishId, WorktopOption } from "./types";

type Group<K extends MatKey> = Record<K, Material>;

/**
 * Painted fronts: matte, or high gloss with a clear coat (a colour can fix
 * its own finish), optionally metallic. Wood stays satin.
 */
function frontMaterial(c: CabinetColor, paint: PaintFinishId) {
  if (c.kind === "wood") return new MeshStandardMaterial({ map: woodTexture(c.wood), roughness: 0.55 });
  if (c.kind === "surface") {
    // Stone, concrete or metal look: the worktop texture, with its own sheen.
    const map = worktopTexture({ id: `front-${c.id}`, label: c.label, ...c.surface });
    const metalness = c.metallic ? 0.35 : 0;
    return c.finish === "gloss"
      ? new MeshPhysicalMaterial({ map, metalness, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 })
      : new MeshStandardMaterial({ map, metalness, roughness: c.surface.roughness ?? 0.6 });
  }
  const finish = c.finish ?? paint;
  if (c.metallic) {
    return finish === "gloss"
      ? new MeshPhysicalMaterial({ color: c.color, metalness: 0.55, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 })
      : new MeshStandardMaterial({ color: c.color, metalness: 0.6, roughness: 0.36 });
  }
  if (finish === "gloss") {
    return new MeshPhysicalMaterial({ color: c.color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 });
  }
  return new MeshStandardMaterial({ color: c.color, roughness: 0.66 });
}

/** Carcass: a darker version of the front, so the gaps between doors read as shadow lines. */
function carcassMaterial(c: CabinetColor) {
  if (c.kind === "wood") return new MeshStandardMaterial({ map: woodTexture(c.wood), color: "#8f8f8f", roughness: 0.7 });
  const col = new Color(c.color);
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  return new MeshStandardMaterial({ color: new Color().setHSL(hsl.h, hsl.s, Math.max(0.03, hsl.l * 0.6)), roughness: 0.75 });
}

export function cabinetMaterials(c: CabinetColor, paint: PaintFinishId) {
  return { front: frontMaterial(c, paint), carcass: carcassMaterial(c) };
}

export function surfaceMaterials(worktop: WorktopOption, backsplash: BacksplashOption, lower: CabinetColor): Group<"worktop" | "splash"> {
  const map = worktopTexture(worktop);
  const roughness = worktop.roughness ?? 0.2;
  let splash: Material;
  if (backsplash.kind === "subway") {
    splash = new MeshStandardMaterial({ map: subwayTexture(), roughness: 0.16 });
  } else if (backsplash.kind === "panel" && backsplash.surface) {
    // A stone or wood panel of its own.
    const surface = { id: `splash-${backsplash.id}`, label: backsplash.label, ...backsplash.surface };
    splash = new MeshStandardMaterial({ map: worktopTexture(surface), roughness: surface.roughness ?? 0.3 });
  } else if (backsplash.kind === "glass") {
    // Back-painted glass in the lower cabinet colour.
    splash = new MeshPhysicalMaterial({ color: lower.color, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 });
  } else {
    splash = new MeshStandardMaterial({ map, roughness: Math.min(0.9, roughness + 0.05) });
  }
  return { worktop: new MeshStandardMaterial({ map, roughness }), splash };
}

export function handleMaterial(option: HandleColorOption | undefined) {
  const color = option?.color ?? "#A7ABB0";
  if (option?.id === "black") return new MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.42 });
  return new MeshStandardMaterial({ color, metalness: 1, roughness: 0.3 });
}

export function ledMaterials(color: string | null): Group<"led" | "ledWash"> {
  const c = new Color(color ?? "#ffb46b");
  return {
    led: new MeshBasicMaterial({ color: c, toneMapped: false }),
    ledWash: new MeshBasicMaterial({
      map: rampTexture("linear"),
      color: c,
      transparent: true,
      opacity: 0.2,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    }),
  };
}

export function wallMaterial(color: string) {
  return new MeshStandardMaterial({ color, roughness: 0.95 });
}

type StaticKey =
  | "gola" | "steel" | "glass" | "basin" | "ceiling" | "frame" | "sky"
  | "glassClear" | "glassFrosted" | "glassFluted" | "glassSmoked" | "glassDecor" | "glassBlack"
  | "frameBlack" | "frameBronze" | "frameGold" | "frameSilver" | "frameChampagne" | "cabLed" | "cabGlow"
  | "granite" | "graniteBowl" | "tapChrome" | "tapBlack" | "tapGold";

/** Cabinet glass: light, see-through panes (no extra render pass, so phones stay smooth). */
function cabinetGlass(color: string, opacity: number, roughness: number, map?: ReturnType<typeof flutedTexture>) {
  return new MeshStandardMaterial({ color, ...(map ? { map } : {}), transparent: true, opacity, roughness, metalness: 0.1, depthWrite: false });
}

/** Materials that never change with the design. */
export function staticMaterials(): Group<StaticKey> {
  return {
    glassClear: cabinetGlass("#dfe9ec", 0.16, 0.04),
    glassFrosted: cabinetGlass("#f1f3f3", 0.72, 0.85),
    glassFluted: cabinetGlass("#ffffff", 0.62, 0.3, flutedTexture()),
    glassSmoked: cabinetGlass("#3a3530", 0.6, 0.06),
    // Black smoked glass: dark, the lit shelves behind it still show.
    glassBlack: cabinetGlass("#0d0d0e", 0.74, 0.05),
    // Clear glass with a frosted ornament (the pattern is in the alpha map).
    glassDecor: new MeshStandardMaterial({
      color: "#f2f4f4",
      alphaMap: decorGlassAlpha(),
      transparent: true,
      opacity: 0.95,
      roughness: 0.45,
      metalness: 0.1,
      depthWrite: false,
    }),
    frameBlack: new MeshStandardMaterial({ color: "#1c1c1c", metalness: 0.6, roughness: 0.4 }),
    frameBronze: new MeshStandardMaterial({ color: "#8c6a43", metalness: 0.85, roughness: 0.35 }),
    frameGold: new MeshStandardMaterial({ color: "#c9a55c", metalness: 1, roughness: 0.28 }),
    frameSilver: new MeshStandardMaterial({ color: "#c3c7cb", metalness: 1, roughness: 0.3 }),
    frameChampagne: new MeshStandardMaterial({ color: "#c8b58f", metalness: 1, roughness: 0.32 }),
    cabLed: new MeshBasicMaterial({ color: "#ffd9a8", toneMapped: false }),
    // Black granite composite sink: fine light speckle on near-black.
    granite: new MeshStandardMaterial({ map: graniteSinkTexture(), roughness: 0.55 }),
    graniteBowl: new MeshStandardMaterial({ color: "#141517", roughness: 0.7 }),
    tapChrome: new MeshStandardMaterial({ color: "#e6e9ec", metalness: 1, roughness: 0.12 }),
    tapBlack: new MeshStandardMaterial({ color: "#1d1f21", metalness: 0.4, roughness: 0.45 }),
    tapGold: new MeshStandardMaterial({ color: "#c9a55c", metalness: 1, roughness: 0.25 }),
    // Soft glow on the back panel behind the glass (brighter at night).
    cabGlow: new MeshBasicMaterial({
      map: rampTexture("radial"),
      color: "#ffcf96",
      transparent: true,
      opacity: 0.4,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    gola: new MeshStandardMaterial({ color: "#3b3d40", metalness: 0.7, roughness: 0.4 }),
    // Brushed stainless: streaked colour map, fairly rough metal.
    steel: new MeshStandardMaterial({ map: brushedTexture(), color: "#e3e6e9", metalness: 0.9, roughness: 0.3 }),
    glass: new MeshStandardMaterial({ color: "#0b0c0d", metalness: 0.3, roughness: 0.1 }),
    basin: new MeshStandardMaterial({ color: "#6f7377", metalness: 1, roughness: 0.45 }),
    ceiling: new MeshStandardMaterial({ color: "#f3f1ec", roughness: 1 }),
    frame: new MeshStandardMaterial({ color: "#2b2d30", metalness: 0.4, roughness: 0.5 }),
    sky: new MeshBasicMaterial({ color: "#f4f7fb", toneMapped: false }),
  };
}

/** Dispose after the replacement has rendered, so compiled programs are reused. */
export function disposeLater(items: Iterable<{ dispose: () => void } | null | undefined>) {
  const list = [...items];
  setTimeout(() => {
    for (const m of list) m?.dispose();
  }, 1500);
}

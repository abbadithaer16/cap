/**
 * Procedural CanvasTextures. No image files are loaded: every surface is
 * drawn here from the colours in the client's catalogue, once, and cached
 * for the life of the page.
 *
 * Every texture tiles seamlessly: wavy lines use whole-period sine waves and
 * veins, blotches and chips are drawn again at the opposite edges.
 */
import { CanvasTexture, ClampToEdgeWrapping, NoColorSpace, RepeatWrapping, SRGBColorSpace } from "three";
import type { Texture } from "three";

import type { FloorOption, WoodParams, WorktopOption } from "./types";

const cache = new Map<string, Texture>();

function cached(key: string, make: () => Texture) {
  let t = cache.get(key);
  if (!t) {
    t = make();
    cache.set(key, t);
  }
  return t;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

/** `sizeCm`: how many centimetres one tile of the texture covers (u, v). */
function toTexture(c: HTMLCanvasElement, sizeCm: [number, number], anisotropy = 4, color = true) {
  const t = new CanvasTexture(c);
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1 / sizeCm[0], 1 / sizeCm[1]);
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

/** Draw `fn` at the 9 wrapped offsets so shapes crossing an edge tile cleanly. */
function wrapped(w: number, h: number, fn: (dx: number, dy: number) => void) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn(dx, dy);
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const rgba = (hex: string, a: number) => {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

function blotches(ctx: CanvasRenderingContext2D, S: number, rand: () => number, count: number, colors: string[], rMin: number, rMax: number, aMin: number, aMax: number) {
  for (let i = 0; i < count; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = rMin + rand() * (rMax - rMin);
    const col = colors[Math.floor(rand() * colors.length)];
    const a = aMin + rand() * (aMax - aMin);
    wrapped(S, S, (dx, dy) => {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, rgba(col, a));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    });
  }
}

function noise(ctx: CanvasRenderingContext2D, S: number, rand: () => number, amount: number) {
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** Wood grain along v, tinted by `p`. One tile covers grainScale x 2*grainScale cm. */
export function woodTexture(p: WoodParams): Texture {
  return cached(`wood-${p.base}-${p.dark}-${p.light}-${p.grainScale}-${p.seed}`, () => {
    const W = 512;
    const H = 1024;
    const { c, ctx } = canvas(W, H);
    const rand = rng(p.seed);
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, W, H);

    // Broad colour bands (different boards / growth zones)
    for (let i = 0; i < 18; i++) {
      const x = rand() * W;
      const bw = 10 + rand() * 60;
      ctx.fillStyle = rgba(rand() > 0.5 ? p.light : p.dark, 0.05 + rand() * 0.08);
      for (const dx of [-W, 0, W]) ctx.fillRect(x + dx, 0, bw, H);
    }
    // Grain lines: whole-period waves so the texture tiles vertically.
    for (let i = 0; i < 170; i++) {
      const x0 = rand() * W;
      const k1 = 1 + Math.floor(rand() * 3);
      const k2 = 3 + Math.floor(rand() * 5);
      const a1 = 2 + rand() * 9;
      const a2 = rand() * 2.5;
      const p1 = rand() * Math.PI * 2;
      const p2 = rand() * Math.PI * 2;
      ctx.strokeStyle = rgba(rand() > 0.25 ? p.dark : p.light, 0.08 + rand() * 0.28);
      ctx.lineWidth = 0.6 + rand() * 2.2;
      for (const dx of [-W, 0, W]) {
        ctx.beginPath();
        for (let y = 0; y <= H; y += 8) {
          const t = (y / H) * Math.PI * 2;
          const x = x0 + dx + Math.sin(t * k1 + p1) * a1 + Math.sin(t * k2 + p2) * a2;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = rgba(p.dark, 0.08 + rand() * 0.18);
      ctx.fillRect(rand() * W, rand() * H, 1, 2 + rand() * 6);
    }
    return toTexture(c, [p.grainScale, p.grainScale * 2]);
  });
}

/** Marble: soft clouds and branching veins (accents[0] main, accents[1] thin secondary). */
function marble(o: WorktopOption): Texture {
  const S = 1024;
  const { c, ctx } = canvas(S, S);
  const rand = rng(o.seed ?? 7);
  const [vein, vein2] = [o.accents?.[0] ?? "#8F8A83", o.accents?.[1] ?? o.accents?.[0] ?? "#8F8A83"];
  ctx.fillStyle = o.color;
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, rand, 40, [vein, o.color, "#ffffff"], 60, 260, 0.05, 0.12);

  const draw = (x: number, y: number, angle: number, steps: number, width: number, alpha: number, color: string, depth: number) => {
    const pts: [number, number][] = [[x, y]];
    let a = angle;
    for (let i = 0; i < steps; i++) {
      a += (rand() - 0.5) * 0.5;
      x += Math.cos(a) * 7;
      y += Math.sin(a) * 7;
      pts.push([x, y]);
      if (depth < 1 && rand() < 0.02) draw(x, y, a + (rand() - 0.5) * 1.6, steps * 0.4, width * 0.6, alpha * 0.8, color, depth + 1);
    }
    wrapped(S, S, (dx, dy) => {
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + dx, py + dy) : ctx.lineTo(px + dx, py + dy)));
      ctx.strokeStyle = rgba(color, alpha * 0.18);
      ctx.lineWidth = width * 5;
      ctx.stroke();
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = width;
      ctx.stroke();
    });
  };
  // Calacatta-style: a few bold veins plus fine secondary ones.
  for (let i = 0; i < 4; i++) draw(rand() * S, rand() * S, rand() * Math.PI * 2, 90 + rand() * 70, 1.6 + rand() * 1.6, 0.42 + rand() * 0.25, vein, 0);
  for (let i = 0; i < 6; i++) draw(rand() * S, rand() * S, rand() * Math.PI * 2, 50 + rand() * 60, 0.5 + rand() * 0.7, 0.25 + rand() * 0.2, vein2, 0);
  return toTexture(c, [170, 170], 8);
}

/** Granite / quartz: dense multi-tone speckle. Quartz is finer and softer. */
function speckle(o: WorktopOption, fine: boolean): Texture {
  const S = 512;
  const { c, ctx } = canvas(S, S);
  const rand = rng(o.seed ?? 3);
  const tones = o.accents?.length ? o.accents : ["#3A3B3E", "#56575B"];
  ctx.fillStyle = o.color;
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, rand, fine ? 20 : 30, tones, 20, 80, 0.04, fine ? 0.06 : 0.12);
  const count = fine ? 5000 : 14000;
  for (let i = 0; i < count; i++) {
    const tone = tones[Math.floor(rand() * tones.length)];
    ctx.fillStyle = rgba(tone, fine ? 0.25 + rand() * 0.35 : 0.35 + rand() * 0.55);
    const s = rand() < (fine ? 0.95 : 0.8) ? 1 : 2 + rand() * (fine ? 1 : 2.5);
    ctx.fillRect(rand() * S, rand() * S, s, s);
  }
  return toTexture(c, [fine ? 40 : 60, fine ? 40 : 60]);
}

function concrete(o: WorktopOption): Texture {
  const S = 512;
  const { c, ctx } = canvas(S, S);
  const rand = rng(o.seed ?? 5);
  ctx.fillStyle = o.color;
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, rand, 160, ["#bebcb7", "#6e6c68"], 12, 90, 0.08, 0.16);
  noise(ctx, S, rand, 14);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(70,68,65,${0.2 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.arc(rand() * S, rand() * S, 0.6 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(c, [120, 120]);
}

/**
 * Oxidised metal: patina clouds in the accent colours (bronze, rust, dark
 * and pale tones), soft vertical runs and a fine grain.
 */
function rust(o: WorktopOption): Texture {
  const S = 512;
  const { c, ctx } = canvas(S, S);
  const rand = rng(o.seed ?? 61);
  const tones = o.accents?.length ? o.accents : ["#8B6A4C", "#4A3C31", "#9C8E7E"];
  ctx.fillStyle = o.color;
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, rand, 70, tones, 30, 150, 0.1, 0.28);
  blotches(ctx, S, rand, 220, tones, 4, 26, 0.12, 0.35);
  // Runs: thin, faint vertical streaks the full height, so the tile repeats.
  for (let i = 0; i < 60; i++) {
    const x = rand() * S;
    ctx.fillStyle = rgba(tones[Math.floor(rand() * tones.length)], 0.04 + rand() * 0.08);
    for (const dx of [-S, 0, S]) ctx.fillRect(x + dx, 0, 1 + rand() * 5, S);
  }
  noise(ctx, S, rand, 18);
  return toTexture(c, [90, 90]);
}

/** Terrazzo: pale base with angular chips in the accent colours. */
function terrazzo(o: WorktopOption): Texture {
  const S = 1024;
  const { c, ctx } = canvas(S, S);
  const rand = rng(o.seed ?? 37);
  const chips = o.accents?.length ? o.accents : ["#B5654A", "#6E7173"];
  ctx.fillStyle = o.color;
  ctx.fillRect(0, 0, S, S);
  noise(ctx, S, rand, 8);
  const chip = (size: number) => {
    const x = rand() * S;
    const y = rand() * S;
    const col = chips[Math.floor(rand() * chips.length)];
    const n = 4 + Math.floor(rand() * 3);
    const rot = rand() * Math.PI * 2;
    const radii = Array.from({ length: n }, () => size * (0.55 + rand() * 0.45));
    wrapped(S, S, (dx, dy) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = rot + (k / n) * Math.PI * 2;
        const px = x + dx + Math.cos(a) * radii[k];
        const py = y + dy + Math.sin(a) * radii[k];
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    });
  };
  for (let i = 0; i < 90; i++) chip(8 + rand() * 14);
  for (let i = 0; i < 700; i++) chip(1.5 + rand() * 4);
  return toTexture(c, [80, 80], 8);
}

export function worktopTexture(o: WorktopOption): Texture {
  if (o.kind === "wood" && o.wood) return woodTexture(o.wood);
  return cached(`worktop-${o.id}-${o.kind}-${o.color}-${(o.accents ?? []).join()}-${o.seed ?? 0}`, () => {
    if (o.kind === "marble") return marble(o);
    if (o.kind === "granite") return speckle(o, false);
    if (o.kind === "quartz") return speckle(o, true);
    if (o.kind === "terrazzo") return terrazzo(o);
    if (o.kind === "rust") return rust(o);
    return concrete(o);
  });
}

/**
 * White subway tiles, 15 x 7.5 cm, running bond. The texture's v axis runs
 * along the backsplash (world UVs follow the longer side), so tiles are
 * long along canvas Y.
 */
export function subwayTexture(): Texture {
  return cached("subway", () => {
    const pxPerCm = 8;
    const W = 30 * pxPerCm; // 4 rows of 7.5 cm (world height)
    const H = 60 * pxPerCm; // 4 tiles of 15 cm (world length)
    const { c, ctx } = canvas(W, H);
    const rand = rng(61);
    ctx.fillStyle = "#d6d2cb";
    ctx.fillRect(0, 0, W, H);
    const row = 7.5 * pxPerCm;
    const len = 15 * pxPerCm;
    const grout = 0.35 * pxPerCm;
    for (let r = 0; r < 4; r++) {
      const offset = r % 2 ? len / 2 : 0;
      for (let k = -1; k < 5; k++) {
        const y = k * len + offset;
        const tone = 244 - Math.floor(rand() * 8);
        const x0 = r * row + grout / 2;
        const y0 = y + grout / 2;
        const w = row - grout;
        const h = len - grout;
        ctx.fillStyle = `rgb(${tone},${tone},${tone - 2})`;
        ctx.fillRect(x0, y0, w, h);
        // soft bevel
        const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
        g.addColorStop(0, "rgba(255,255,255,0.5)");
        g.addColorStop(0.12, "rgba(255,255,255,0)");
        g.addColorStop(0.88, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,0.07)");
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, w, h);
      }
    }
    return toTexture(c, [30, 60]);
  });
}

/** Floor: 60 cm porcelain tiles or a staggered oak parquet. Applied to a plane with 0..1 UVs. */
export function floorTexture(o: FloorOption, planeSizeCm: number): Texture {
  const t = cached(`floor-${o.id}-${o.kind}-${o.color}-${o.line}`, () => {
    if (o.kind === "parquet") {
      const W = 512;
      const H = 1024;
      const { c, ctx } = canvas(W, H);
      const rand = rng(71);
      const plankW = W / 4; // 20 cm
      const plankL = H / 2; // 120 cm, texture covers 80 x 240 cm
      for (let col = 0; col < 4; col++) {
        const offset = (col % 2) * (plankL / 2) + (col === 3 ? plankL / 4 : 0);
        for (let k = -1; k < 3; k++) {
          const y = k * plankL + offset;
          const shade = (rand() - 0.5) * 30;
          const [r, g, b] = rgb(o.color);
          ctx.fillStyle = `rgb(${r + shade},${g + shade * 0.8},${b + shade * 0.6})`;
          ctx.fillRect(col * plankW, y, plankW, plankL);
          for (let i = 0; i < 26; i++) {
            ctx.strokeStyle = rgba(o.line, 0.06 + rand() * 0.14);
            ctx.lineWidth = 0.6 + rand() * 1.6;
            const x0 = col * plankW + rand() * plankW;
            const amp = 1 + rand() * 3;
            const ph = rand() * 6;
            ctx.beginPath();
            for (let yy = 0; yy <= plankL; yy += 16) {
              const x = x0 + Math.sin(yy / 60 + ph) * amp;
              if (yy === 0) ctx.moveTo(x, y + yy);
              else ctx.lineTo(x, y + yy);
            }
            ctx.stroke();
          }
          ctx.fillStyle = rgba(o.line, 0.9);
          ctx.fillRect(col * plankW, y, plankW, 2);
        }
        ctx.fillStyle = rgba(o.line, 0.9);
        ctx.fillRect(col * plankW, 0, 2, H);
      }
      const tex = toTexture(c, [1, 1], 8);
      tex.userData.tileCm = [80, 240];
      return tex;
    }
    const S = 512;
    const { c, ctx } = canvas(S, S);
    const rand = rng(17);
    ctx.fillStyle = o.color;
    ctx.fillRect(0, 0, S, S);
    blotches(ctx, S, rand, 40, ["#ffffff", o.line], 30, 150, 0.06, 0.16);
    ctx.fillStyle = o.line;
    for (const p of [0, S / 2]) {
      ctx.fillRect(p, 0, 2, S);
      ctx.fillRect(0, p, S, 2);
    }
    const tex = toTexture(c, [1, 1], 8);
    tex.userData.tileCm = [120, 120];
    return tex;
  });
  const [tu, tv] = t.userData.tileCm as [number, number];
  t.repeat.set(planeSizeCm / tu, planeSizeCm / tv);
  return t;
}

/** Fine brushed-metal streaks, used as a subtle colour map on steel. */
export function brushedTexture(): Texture {
  return cached("brushed", () => {
    const S = 256;
    const { c, ctx } = canvas(S, S);
    const rand = rng(83);
    ctx.fillStyle = "#eceef0";
    ctx.fillRect(0, 0, S, S);
    // Fine vertical brushing, low contrast.
    for (let i = 0; i < 700; i++) {
      const x = rand() * S;
      const tone = rand() > 0.5 ? 255 : 205;
      ctx.fillStyle = `rgba(${tone},${tone},${tone},${0.04 + rand() * 0.08})`;
      ctx.fillRect(x, 0, 0.5 + rand(), S);
    }
    const t = toTexture(c, [1, 1], 4);
    t.repeat.set(3, 1);
    return t;
  });
}

/** Alpha ramps for the fake light washes: "linear" (v: 0 -> 1) or "radial". */
export function rampTexture(kind: "linear" | "radial"): Texture {
  return cached(`ramp-${kind}`, () => {
    const S = kind === "linear" ? 128 : 128;
    const { c, ctx } = canvas(kind === "linear" ? 8 : S, S);
    if (kind === "linear") {
      const g = ctx.createLinearGradient(0, S, 0, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.55, "rgba(255,255,255,0.28)");
      g.addColorStop(1, "rgba(255,255,255,1)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 8, S);
    } else {
      const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.45, "rgba(255,255,255,0.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    }
    const t = new CanvasTexture(c);
    t.colorSpace = NoColorSpace;
    t.wrapS = ClampToEdgeWrapping;
    t.wrapT = ClampToEdgeWrapping;
    t.needsUpdate = true;
    return t;
  });
}

/**
 * Fluted (reeded) glass: one rounded rib per tile, light in the middle and
 * darker at the edges. Tiles every 2.5 cm across the pane.
 */
export function flutedTexture(): Texture {
  return cached("fluted", () => {
    const { c, ctx } = canvas(32, 4);
    const g = ctx.createLinearGradient(0, 0, 32, 0);
    g.addColorStop(0, "#9aa3a6");
    g.addColorStop(0.35, "#eef2f2");
    g.addColorStop(0.65, "#ffffff");
    g.addColorStop(1, "#8d9699");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 4);
    return toTexture(c, [2.5, 100]);
  });
}

/**
 * Decorative glass, as an alpha map for one whole pane (0..1 UVs): clear
 * glass with a frosted ornament of stacked medallions and scrolls down the
 * middle, and a frosted border line.
 */
export function decorGlassAlpha(): Texture {
  return cached("decor-glass", () => {
    const W = 160;
    const H = 400;
    const { c, ctx } = canvas(W, H);
    ctx.fillStyle = "#2e2e2e";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#e6e6e6";
    ctx.fillStyle = "#e6e6e6";
    ctx.lineCap = "round";
    ctx.lineWidth = 3;
    ctx.strokeRect(9, 9, W - 18, H - 18);
    const cx = W / 2;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 28);
    ctx.lineTo(cx, H - 28);
    ctx.stroke();
    for (const cy of [92, 200, 308]) {
      // Medallion: an oval, a diamond inside, scrolls either side.
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 30, 44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 26);
      ctx.lineTo(cx + 15, cy);
      ctx.lineTo(cx, cy + 26);
      ctx.lineTo(cx - 15, cy);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 5;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + sx * 22, cy + sy * 34);
          ctx.bezierCurveTo(cx + sx * 64, cy + sy * 40, cx + sx * 66, cy + sy * 6, cx + sx * 46, cy + sy * 4);
          ctx.bezierCurveTo(cx + sx * 34, cy + sy * 2, cx + sx * 34, cy + sy * 18, cx + sx * 44, cy + sy * 18);
          ctx.stroke();
        }
      }
    }
    const t = new CanvasTexture(c);
    t.colorSpace = NoColorSpace;
    t.wrapS = ClampToEdgeWrapping;
    t.wrapT = ClampToEdgeWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });
}

/** Black granite sink: near-black with a fine light speckle. */
export function graniteSinkTexture(): Texture {
  return cached("granite-sink", () => {
    const S = 128;
    const { c, ctx } = canvas(S, S);
    const rand = rng(91);
    ctx.fillStyle = "#1a1b1d";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() < 0.7 ? "rgba(70,72,76,0.8)" : "rgba(150,152,156,0.7)";
      ctx.fillRect(rand() * S, rand() * S, 1, 1);
    }
    return toTexture(c, [20, 20]);
  });
}

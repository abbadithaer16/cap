/**
 * The visitor's real room (the "measurements" step): wall frames, openings
 * and fixed points, and cabinet runs that fill each wall exactly around
 * them. Free of three.js: the step UI, the layout, the message and the 3D
 * builder all use it.
 *
 * Walls: A is the main wall (x from 0 to A, at z = 0). In L and U kitchens
 * B is the wall at x = 0 and C the wall at x = A; in a parallel kitchen B
 * faces A across the room (at z = gap). Distances on B and C run from their
 * corner with A; on A from its corner with B (L, U) or its start (one wall,
 * parallel); on a parallel B from the same end as A.
 *
 * Each wall is also the frame of its cabinet run (see layout.ts RunDef):
 * `toU` turns a distance from the corner into the run's u coordinate.
 */
import type { RunBlock, RunDef } from "./layout";
import type { Dimensions, KitchenState, LayoutId, RoomOpening, RoomSpec, Unit, WallIndex } from "./types";

/** Accepted values of the measurement inputs, cm. */
export const ROOM_LIMITS = {
  wall: [100, 800],
  ceiling: [220, 400],
  gap: [160, 600],
  islandLength: [90, 400],
  islandWidth: [60, 150],
  opening: [30, 500],
  sill: [0, 250],
  windowHeight: [20, 300],
} as const;

export const DEFAULT_CEILING = 270;
export const DEFAULT_ISLAND: [number, number] = [180, 90];
export const DEFAULT_GAP = 260;
export const DOOR_HEIGHT = 210;
/** Free space kept on each side of a door, cm. */
export const DOOR_CLEARANCE = 10;
export const WINDOW_DEFAULT = { width: 100, sill: 110, height: 120 };
export const DOOR_DEFAULT = { width: 90 };
/** Standard cabinet widths the automatic layout uses, cm. */
export const CABINET_WIDTHS = [90, 80, 60, 50, 45, 40, 30] as const;
/** Measured walls per layout. */
export const WALLS_OF: Record<LayoutId, 1 | 2 | 3> = { I: 1, L: 2, U: 3, P: 2 };
/** Walkway kept around an island and between parallel runs, cm. */
export const ISLAND_AISLE = 100;
/** Worktop height the window sill is checked against, cm. */
export const WORKTOP_HEIGHT = 90;

const STEEL_SLOT = 93.6;
const INTEGRATED_SLOT = 60;
const TALL_SLOT = 60;
const ISLAND_OVERHANG = 25;
const RUN_OF = ["main", "side", "side2"] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

export function defaultRoom(): RoomSpec {
  return { ceiling: DEFAULT_CEILING, openings: [] };
}

/** Wall cabinets and tall units follow the ceiling: their top line is 10 cm under it (215 to 255 cm). */
export function roomDims(dims: Dimensions, state: { room?: RoomSpec }): Dimensions {
  const H = state.room?.ceiling;
  if (!H) return dims;
  const top = Math.round(clamp(H - 10, 215, 255));
  return { ...dims, ceiling: H, tallHeight: top, wallHeight: top - dims.wallBottom };
}

export const roomGap = (state: { room?: RoomSpec }) => state.room?.gap ?? DEFAULT_GAP;
export const islandSize = (state: { room?: RoomSpec }): [number, number] => state.room?.islandSize ?? DEFAULT_ISLAND;

/** Whether distances run from a corner (L, U) or from the start of the wall (one wall, parallel). */
export const fromCorner = (layout: LayoutId) => layout === "L" || layout === "U";

export interface WallFrame {
  index: WallIndex;
  /** Frame of the wall (and of its cabinet run): rotation about y and origin, cm. */
  angle: number;
  x: number;
  z: number;
  length: number;
  /** The corner is at the end of the frame (u = length - distance). */
  reversed: boolean;
}

export function wallFrames(state: Pick<KitchenState, "layout" | "walls" | "room">): WallFrame[] {
  const [A, B, C] = state.walls;
  const frames: WallFrame[] = [{ index: 0, angle: 0, x: 0, z: 0, length: A, reversed: false }];
  if (state.layout === "L" || state.layout === "U") frames.push({ index: 1, angle: Math.PI / 2, x: 0, z: B, length: B, reversed: true });
  if (state.layout === "U") frames.push({ index: 2, angle: -Math.PI / 2, x: A, z: 0, length: C, reversed: false });
  if (state.layout === "P") frames.push({ index: 1, angle: Math.PI, x: B, z: roomGap(state), length: B, reversed: true });
  return frames;
}

/** Run u of a distance `t` from the wall's corner (or start). */
export const toU = (f: WallFrame, t: number) => (f.reversed ? f.length - t : t);

/** [start, end] of an opening along its wall, clipped to the wall; null when it is off the wall. */
export function openingRange(o: RoomOpening, f: WallFrame): [number, number] | null {
  const t0 = clamp(o.at, 0, f.length);
  const t1 = clamp(o.at + o.width, 0, f.length);
  return t1 - t0 >= 1 ? [t0, t1] : null;
}

const uRange = (f: WallFrame, [t0, t1]: [number, number]): [number, number] => {
  const a = toU(f, t0);
  const b = toU(f, t1);
  return [Math.min(a, b), Math.max(a, b)];
};

/* ------------------------------------------------------------------ */
/* Exact fit with standard widths                                       */
/* ------------------------------------------------------------------ */

/** Preference of each width: 60 first, then the double doors, then the narrow ones. */
const WIDTH_COST: Record<number, number> = { 60: 1, 90: 1.1, 80: 1.1, 50: 1.25, 45: 1.3, 40: 1.35, 30: 1.5 };
const tileMemo = new Map<number, number[]>();

/**
 * Standard widths that fill `len` cm best: the smallest filler panel, then
 * the fewest and most usual cabinets. `rest` is the filler (0 when exact).
 */
export function tile(len: number): { widths: number[]; rest: number } {
  const n = Math.floor(len + 1e-6);
  if (n < 30) return { widths: [], rest: Math.max(0, len) };
  let widths = tileMemo.get(n);
  if (!widths) {
    const cost = new Float64Array(n + 1).fill(Infinity);
    const prev = new Int16Array(n + 1);
    cost[0] = 0;
    for (let s = 1; s <= n; s++) {
      for (const w of CABINET_WIDTHS) {
        if (s < w || cost[s - w] === Infinity) continue;
        const c = cost[s - w] + WIDTH_COST[w];
        if (c < cost[s] - 1e-9) {
          cost[s] = c;
          prev[s] = w;
        }
      }
    }
    let s = n;
    while (s > 0 && cost[s] === Infinity) s--;
    widths = [];
    for (let k = s; k > 0; k -= prev[k]) widths.push(prev[k]);
    widths.sort((a, b) => b - a);
    tileMemo.set(n, widths);
  }
  return { widths, rest: round1(len - widths.reduce((a, w) => a + w, 0)) };
}

type SlotKind = "module" | "filler" | "sink" | "hob" | "hood";
interface Slot {
  u0: number;
  u1: number;
  kind: SlotKind;
}

/** Free stretches of [s, e] around `taken` ranges. */
function freePieces([s, e]: [number, number], taken: [number, number][]): [number, number][] {
  const sorted = [...taken].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let u = s;
  for (const [a, b] of sorted) {
    if (b <= u) continue;
    if (a >= e) break;
    if (a > u) out.push([u, Math.min(a, e)]);
    u = Math.max(u, b);
  }
  if (e > u) out.push([u, e]);
  return out.filter(([a, b]) => b - a > 0.05);
}

/** Filler left over when the free stretches are filled with standard widths. */
function waste(span: [number, number], taken: [number, number][]) {
  return freePieces(span, taken).reduce((sum, [a, b]) => sum + tile(b - a).rest, 0);
}

/**
 * Slots filling `span` around blocks (left empty) and appliance cells (kept),
 * each free stretch filled exactly with standard widths plus one filler panel,
 * which goes against a wall, corner, door or appliance housing (`hard`).
 */
function fillZone(span: [number, number], blocks: [number, number][], cells: Slot[], hard: (u: number) => boolean): Slot[] {
  type Item = { u0: number; u1: number; cell?: Slot };
  const items: Item[] = [...blocks.map(([u0, u1]) => ({ u0, u1 })), ...cells.map((c) => ({ u0: c.u0, u1: c.u1, cell: c }))].sort(
    (a, b) => a.u0 - b.u0,
  );
  const out: Slot[] = [];
  const piece = (a: number, b: number) => {
    if (b - a < 0.5) return;
    const { widths, rest } = tile(b - a);
    const fillerFirst = rest >= 0.5 && hard(a) && !hard(b);
    let u = a;
    if (fillerFirst) {
      out.push({ u0: u, u1: u + rest, kind: "filler" });
      u += rest;
    }
    for (const w of widths) {
      out.push({ u0: u, u1: u + w, kind: "module" });
      u += w;
    }
    if (!fillerFirst && rest >= 0.5) out.push({ u0: u, u1: b, kind: "filler" });
  };
  let cursor = span[0];
  for (const it of items) {
    if (it.u1 <= cursor + 0.01 && !it.cell) continue;
    piece(cursor, clamp(it.u0, cursor, span[1]));
    if (it.cell) out.push(it.cell);
    cursor = clamp(Math.max(cursor, it.u1), span[0], span[1]);
  }
  piece(cursor, span[1]);
  return out;
}

/**
 * Best place for an appliance cell `w` wide near `center`: inside the span,
 * clear of `taken`, leaving the least filler. Within `shift` cm of the
 * centre if it can; otherwise anywhere on the run (closest first).
 */
function placeCell(span: [number, number], taken: [number, number][], w: number, center: number, shift: number): [number, number] | null {
  const ideal = center - w / 2;
  let best: { u0: number; score: number } | null = null;
  const tryAt = (u0: number, far: boolean) => {
    if (u0 < span[0] - 0.01 || u0 + w > span[1] + 0.01) return;
    if (taken.some(([a, b]) => u0 < b - 0.01 && u0 + w > a + 0.01)) return;
    const score = waste(span, [...taken, [u0, u0 + w]]) + Math.abs(u0 - ideal) * 0.2 + (far ? 1000 : 0);
    if (!best || score < best.score - 1e-6) best = { u0, score };
  };
  const edges = [span[0], span[1] - w, ...taken.flatMap(([a, b]) => [b, a - w])];
  for (let d = -shift; d <= shift; d++) tryAt(Math.round(ideal) + d, false);
  for (const u of edges) if (Math.abs(u - ideal) <= shift) tryAt(u, false);
  if (!best) {
    for (let u = Math.ceil(span[0]); u + w <= span[1] + 0.01; u++) tryAt(u, true);
    for (const u of edges) tryAt(u, true);
  }
  const found = best as { u0: number } | null;
  return found ? [round1(found.u0), round1(found.u0 + w)] : null;
}

/* ------------------------------------------------------------------ */
/* Runs                                                                 */
/* ------------------------------------------------------------------ */

/** Base stretch of a run without its blind corners. */
function cornerSpan(run: RunDef, D: number): [number, number] {
  return [run.base[0] + (run.cornerStart ? D : 0), run.base[1] - (run.cornerEnd ? D : 0)];
}

const zoneRanges = (run: RunDef, zone: "base" | "wall" | "splash") =>
  (run.blocks ?? []).filter((b) => b[zone]).map((b): [number, number] => [b.u0, b.u1]);

const cache: { key: string; runs: RunDef[] } = { key: "", runs: [] };

/** Cabinet runs of a measured room, with their automatic cabinets (cached). */
export function measuredRuns(state: KitchenState, dims: Dimensions): RunDef[] {
  const key = JSON.stringify([state.layout, state.walls, state.room, state.fridge, state.fridgePosition, dims]);
  if (key !== cache.key) {
    cache.runs = buildRuns(state, dims);
    cache.key = key;
  }
  return cache.runs;
}

function buildRuns(state: KitchenState, baseDims: Dimensions): RunDef[] {
  const dims = roomDims(baseDims, state);
  const room = state.room ?? defaultRoom();
  const D = dims.baseDepth;
  const WD = dims.wallDepth;
  const layout = state.layout;
  const frames = wallFrames(state);
  const A = state.walls[0];

  const runs: RunDef[] = frames.map((f) => {
    const len = f.length;
    const run: RunDef = {
      key: RUN_OF[f.index],
      wallIndex: f.index,
      angle: f.angle,
      x: f.x,
      z: f.z,
      base: [0, len],
      wall: [0, len],
      worktop: [0, len],
      splash: [0, len],
      blocks: [],
    };
    if (f.index === 0) {
      run.main = true;
      if (layout === "L" || layout === "U") Object.assign(run, { cornerStart: true, wallAtStart: true });
      if (layout === "U") Object.assign(run, { cornerEnd: true, wallAtEnd: true });
      else run.exposedEnd = true;
      if (layout === "I" || layout === "P") run.exposedStart = true;
    } else if (layout === "P") {
      Object.assign(run, { exposedStart: true, exposedEnd: true });
    } else if (f.index === 1) {
      Object.assign(run, { base: [0, len - D], wall: [0, len - WD], worktop: [0, len - D - 2], splash: [0, len - 1], exposedStart: true });
    } else {
      Object.assign(run, { base: [D, len], wall: [WD, len], worktop: [D + 2, len], splash: [1, len], exposedEnd: true });
    }
    return run;
  });
  const main = runs[0];
  const block = (run: RunDef, b: RunBlock) => run.blocks!.push(b);

  // Doors: nothing in front of them (plus a little clearance). Windows: no
  // wall cabinets in front of them; the base cabinets run on underneath.
  const wallTop = dims.wallBottom + dims.wallHeight;
  for (const o of room.openings) {
    const f = frames[o.wall];
    const run = runs[o.wall];
    const range = f && openingRange(o, f);
    if (!run || !range) continue;
    const [u0, u1] = uRange(f, range);
    if (o.kind === "door") {
      block(run, { u0: u0 - DOOR_CLEARANCE, u1: u1 + DOOR_CLEARANCE, base: true, wall: true, splash: true, kind: "door" });
      // A door next to a corner keeps the main wall's corner free too.
      if (fromCorner(layout) && o.wall === 1 && range[0] - DOOR_CLEARANCE < D) {
        block(main, { u0: 0, u1: D, base: true, wall: true, splash: true, kind: "corner" });
        main.cornerStart = false;
      }
      if (layout === "U" && o.wall === 2 && range[0] - DOOR_CLEARANCE < D) {
        block(main, { u0: A - D, u1: A, base: true, wall: true, splash: true, kind: "corner" });
        main.cornerEnd = false;
      }
    } else {
      const sill = o.sill ?? WINDOW_DEFAULT.sill;
      const top = sill + (o.height ?? WINDOW_DEFAULT.height);
      const band = sill < wallTop && top > dims.wallBottom;
      const splash = sill < dims.wallBottom;
      if (band || splash) block(run, { u0: u0 - 3, u1: u1 + 3, base: false, wall: band, splash, kind: "window" });
    }
  }
  // A door on the main wall that reaches into a corner takes the corner's place.
  for (const b of main.blocks!) {
    if (!b.base) continue;
    if (main.cornerStart && b.u0 < D) {
      b.u0 = 0;
      main.cornerStart = false;
    }
    if (main.cornerEnd && b.u1 > A - D) {
      b.u1 = A;
      main.cornerEnd = false;
    }
  }

  // Fridge (or a tall unit without one): at the fridge point, else at the free end of the longest wall.
  const fridgeSlot = placeFridge(state, runs, frames, D);
  if (fridgeSlot) {
    const run = runs[fridgeSlot.run];
    const [u0, u1] = fridgeSlot.range;
    if (state.fridge === "none") run.tall = [u0, u1];
    else run.fridge = { slot: [u0, u1], kind: state.fridge };
    block(run, { u0, u1, base: true, wall: true, splash: true, kind: state.fridge === "none" ? "tall" : "fridge" });
  }

  // Sink and hob cells.
  const cells: Slot[][] = runs.map(() => []);
  const taken = (i: number, pad = 0, avoidWindows = false) => [
    ...zoneRanges(runs[i], "base"),
    ...(avoidWindows ? (runs[i].blocks ?? []).filter((b) => b.kind === "window" && b.wall).map((b): [number, number] => [b.u0, b.u1]) : []),
    ...cells[i].map((c): [number, number] => [c.u0 - pad, c.u1 + pad]),
  ];
  const sink = sinkTarget(state, runs, frames, D);
  if (sink) {
    const span = cornerSpan(runs[sink.run], D);
    const r = placeCell(span, taken(sink.run), 60, sink.center, sink.shift);
    if (r) cells[sink.run].push({ u0: r[0], u1: r[1], kind: "sink" });
  }
  const hob = hobTarget(state, runs, frames, D, cells);
  if (hob) {
    const span = cornerSpan(runs[hob.run], D);
    const r =
      placeCell(span, taken(hob.run, hob.given ? 0 : 40, !hob.given), 60, hob.center, hob.shift) ??
      placeCell(span, taken(hob.run), 60, hob.center, hob.shift);
    if (r) cells[hob.run].push({ u0: r[0], u1: r[1], kind: "hob" });
  }

  // Fill every run exactly.
  runs.forEach((run, i) => {
    const bSpan = cornerSpan(run, D);
    const bBlocks = zoneRanges(run, "base");
    const hardAt = (blocks: [number, number][], span: [number, number]) => (u: number) =>
      (Math.abs(u - span[0]) < 0.5 && !!(run.cornerStart || run.wallAtStart)) ||
      (Math.abs(u - span[1]) < 0.5 && !!(run.cornerEnd || run.wallAtEnd)) ||
      blocks.some(([a, b]) => Math.abs(u - a) < 0.5 || Math.abs(u - b) < 0.5);
    const baseSlots = fillZone(bSpan, bBlocks, cells[i], hardAt(bBlocks, bSpan));
    const hobCell = cells[i].find((c) => c.kind === "hob");
    const base = baseSlots.map((c, k): Unit => {
      const w = round1(c.u1 - c.u0);
      const id = `a${k}`;
      if (c.kind === "filler") return { id, w, kind: "filler" };
      if (c.kind === "sink") return { id, w, kind: "sink", sink: { size: "single60", material: "steel", tap: "chrome" } };
      if (c.kind === "hob") return { id, w, kind: "appliance", appliance: "oven", hob: "gas60" };
      const byHob = hobCell && (Math.abs(c.u1 - hobCell.u0) < 0.5 || Math.abs(c.u0 - hobCell.u1) < 0.5);
      if (byHob && w >= 40) return { id, w, kind: "drawer3" };
      return { id, w, kind: w >= 80 ? "door2" : "door" };
    });

    const wSpan: [number, number] = [run.wall[0] + (run.cornerStart ? WD : 0), run.wall[1] - (run.cornerEnd ? WD : 0)];
    const wBlocks = zoneRanges(run, "wall");
    const hood: Slot[] =
      hobCell && hobCell.u0 >= wSpan[0] - 0.5 && hobCell.u1 <= wSpan[1] + 0.5 && !wBlocks.some(([a, b]) => hobCell.u0 < b && hobCell.u1 > a)
        ? [{ u0: hobCell.u0, u1: hobCell.u1, kind: "hood" }]
        : [];
    const wall = fillZone(wSpan, wBlocks, hood, hardAt(wBlocks, wSpan)).map((c, k): Unit => {
      const w = round1(c.u1 - c.u0);
      const id = `w${k}`;
      if (c.kind === "filler") return { id, w, kind: "filler" };
      if (c.kind === "hood") return { id, w, kind: "appliance", hood: "hidden" };
      return { id, w, kind: w >= 80 ? "door2" : "door" };
    });
    run.auto = { base, wall };
  });
  return runs;
}

function placeFridge(state: KitchenState, runs: RunDef[], frames: WallFrame[], D: number): { run: number; range: [number, number] } | null {
  const room = state.room ?? defaultRoom();
  const W = state.fridge === "steel" ? STEEL_SLOT : state.fridge === "integrated" ? INTEGRATED_SLOT : TALL_SLOT;
  const point = room.fridge && runs[room.fridge.wall] ? room.fridge : undefined;
  const candidates: { ri: number; center: number }[] = [];
  if (point) {
    candidates.push({ ri: point.wall, center: toU(frames[point.wall], point.at) });
  } else {
    // A free end of the longest wall first (one wall, parallel: the chosen side first).
    const order = runs.map((_, i) => i).sort((a, b) => runs[b].base[1] - runs[b].base[0] - (runs[a].base[1] - runs[a].base[0]));
    for (const ri of order) {
      const r = runs[ri];
      const [f0, f1] = cornerSpan(r, D);
      // A tall unit in place of the fridge only on a long enough wall.
      if (state.fridge === "none" && f1 - f0 < 260) continue;
      const ends: boolean[] = r.exposedStart && r.exposedEnd ? [state.fridgePosition !== "start", state.fridgePosition === "start"] : r.exposedEnd ? [true] : r.exposedStart ? [false] : [];
      for (const atEnd of ends) candidates.push({ ri, center: atEnd ? f1 - W / 2 : f0 + W / 2 });
    }
  }
  // Keep clear of the water and gas points and of windows (unless the visitor put the fridge there).
  const clash = (ri: number, [u0, u1]: [number, number]) => {
    if (point) return false;
    const f = frames[ri];
    const points = [room.water, room.gas].filter((p) => p && p.wall === ri).map((p) => toU(f, p!.at));
    const windows = (runs[ri].blocks ?? []).filter((b) => b.kind === "window");
    return points.some((c) => c > u0 - 40 && c < u1 + 40) || windows.some((b) => b.u0 < u1 && b.u1 > u0);
  };
  let first: { run: number; range: [number, number] } | null = null;
  for (const c of candidates) {
    const range = fitSlot(runs[c.ri], W, c.center, D);
    if (!range) continue;
    if (!clash(c.ri, range)) return { run: c.ri, range };
    first ??= { run: c.ri, range };
  }
  // Every end is taken: the free stretch nearest to an end of a wall.
  if (!point && first) {
    let best: { run: number; range: [number, number]; d: number } | null = null;
    runs.forEach((r, ri) => {
      const [f0, f1] = cornerSpan(r, D);
      for (let u = f0; u + W <= f1 + 0.01; u += 5) {
        const range = fitSlot(r, W, u + W / 2, D);
        if (!range || clash(ri, range)) continue;
        const d = Math.min(range[0] - f0, f1 - range[1]);
        if (!best || d < best.d) best = { run: ri, range, d };
      }
    });
    const found = best as { run: number; range: [number, number] } | null;
    if (found) return { run: found.run, range: found.range };
  }
  return first;
}

/** A slot `W` wide centred near `center` on the run: inside its span, clear of doors, no slivers beside it. */
function fitSlot(run: RunDef, W: number, center: number, D: number): [number, number] | null {
  const [f0, f1] = cornerSpan(run, D);
  if (f1 - f0 < W + 60) return null;
  const blocks = (run.blocks ?? []).filter((b) => b.base);
  let u0 = clamp(center - W / 2, f0, f1 - W);
  for (let k = 0; k < 3; k++) {
    const hit = blocks.find((b) => u0 < b.u1 - 0.5 && u0 + W > b.u0 + 0.5);
    if (!hit) break;
    const before = hit.u0 - W;
    const after = hit.u1;
    const okBefore = before >= f0 - 0.5;
    const okAfter = after + W <= f1 + 0.5;
    if (okBefore && (!okAfter || Math.abs(before - u0) <= Math.abs(after - u0))) u0 = before;
    else if (okAfter) u0 = after;
    else return null;
  }
  // No slivers between the fridge and a wall end, corner or door.
  if (u0 - f0 < 30) u0 = f0;
  if (f1 - (u0 + W) < 30) u0 = f1 - W;
  for (const b of blocks) {
    if (u0 - b.u1 > 0 && u0 - b.u1 < 30) u0 = b.u1;
    if (b.u0 - (u0 + W) > 0 && b.u0 - (u0 + W) < 30) u0 = b.u0 - W;
  }
  if (u0 < f0 - 0.5 || u0 + W > f1 + 0.5 || blocks.some((b) => u0 < b.u1 - 0.5 && u0 + W > b.u0 + 0.5)) return null;
  return [round1(u0), round1(u0 + W)];
}

/** Default spots (run, share of its length) for the sink and hob of each layout. */
const SINK_AT: Record<LayoutId, [number, number]> = { I: [0, 0.25], L: [1, 0.45], U: [0, 0.5], P: [0, 0.5] };

function sinkTarget(state: KitchenState, runs: RunDef[], frames: WallFrame[], D: number) {
  const room = state.room ?? defaultRoom();
  if (room.water && runs[room.water.wall]) return { run: room.water.wall as number, center: toU(frames[room.water.wall], room.water.at), shift: 15 };
  // Under a window when no water point is given (the widest one).
  const windows = room.openings
    .filter((o) => o.kind === "window" && runs[o.wall] && openingRange(o, frames[o.wall]))
    .sort((a, b) => b.width - a.width);
  if (windows[0]) {
    const o = windows[0];
    const [t0, t1] = openingRange(o, frames[o.wall])!;
    return { run: o.wall as number, center: toU(frames[o.wall], (t0 + t1) / 2), shift: 15 };
  }
  const [ri, frac] = SINK_AT[state.layout];
  const run = runs[ri] ?? runs[0];
  const [f0, f1] = cornerSpan(run, D);
  return { run: runs[ri] ? ri : 0, center: f0 + (f1 - f0) * frac, shift: 60 };
}

function hobTarget(state: KitchenState, runs: RunDef[], frames: WallFrame[], D: number, cells: Slot[][]) {
  const room = state.room ?? defaultRoom();
  if (room.gas && runs[room.gas.wall]) return { run: room.gas.wall as number, center: toU(frames[room.gas.wall], room.gas.at), shift: 15, given: true };
  const sinkRun = cells.findIndex((c) => c.some((s) => s.kind === "sink"));
  // Another wall than the sink's when there is one: the longest.
  let ri = -1;
  let best = -1;
  runs.forEach((r, i) => {
    const [f0, f1] = cornerSpan(r, D);
    if (i !== sinkRun && f1 - f0 > best) {
      best = f1 - f0;
      ri = i;
    }
  });
  if (ri < 0 || best < 90) ri = sinkRun < 0 ? 0 : sinkRun;
  const [f0, f1] = cornerSpan(runs[ri], D);
  let center = (f0 + f1) / 2;
  const sink = cells[ri].find((s) => s.kind === "sink");
  if (sink) center = (sink.u0 + sink.u1) / 2 < (f0 + f1) / 2 ? f0 + (f1 - f0) * 0.75 : f0 + (f1 - f0) * 0.25;
  return { run: ri, center, shift: 90, given: false };
}

/** The fridge (or tall unit) slot of a measured room, if it fits. */
export function measuredFridgeSlot(state: KitchenState, dims: Dimensions): [number, number] | null {
  for (const r of measuredRuns(state, dims)) {
    if (r.fridge) return r.fridge.slot;
    if (r.tall && state.fridge === "none") return r.tall;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Island                                                               */
/* ------------------------------------------------------------------ */

export interface MeasuredIsland {
  x0: number;
  z0: number;
  length: number;
  /** Cabinet depth (the width minus the seating overhang), cm. */
  depth: number;
}

/** Where the measured island stands, or null when it does not fit with a walkway around it. */
export function measuredIsland(state: KitchenState, dims: Dimensions): MeasuredIsland | null {
  const [A, B] = state.walls;
  const D = dims.baseDepth;
  const [length, width] = islandSize(state);
  const seated = state.seating !== "none";
  const depth = Math.max(60, width - (seated ? ISLAND_OVERHANG : 0));
  const z0 = D + ISLAND_AISLE;
  let x0 = 0;
  let x1 = A;
  if (state.layout === "L") x0 = D + ISLAND_AISLE;
  if (state.layout === "U") {
    x0 = D + ISLAND_AISLE;
    x1 = A - D - ISLAND_AISLE;
  }
  if (state.layout === "P") {
    x1 = Math.max(A, B);
    if (z0 + width + ISLAND_AISLE > roomGap(state) - D + 0.5) return null;
  }
  if (x1 - x0 < length - 0.5) return null;
  const cx = (x0 + x1) / 2;
  return { x0: cx - length / 2, z0, length, depth };
}

/** Island cabinets filling its measured length exactly: drawers in the middle. */
export function measuredIslandUnits(length: number): Unit[] {
  const { widths, rest } = tile(length);
  const units: Unit[] = widths.map((w, i) => {
    const inner = i > 0 && i < widths.length - 1;
    const drawers = widths.length === 2 ? i === 1 : inner;
    return { id: `i${i}`, w, kind: drawers ? "drawer3" : w >= 80 ? "door2" : "door" };
  });
  if (rest >= 0.5) units.push({ id: "if", w: rest, kind: "filler" });
  return units;
}

/* ------------------------------------------------------------------ */
/* Checks shown in the measurements step                                */
/* ------------------------------------------------------------------ */

export type RoomIssueKey =
  | "wallRange"
  | "openingTooWide"
  | "openingOutside"
  | "openingOverlap"
  | "windowAboveCeiling"
  | "windowLow"
  | "pointOutside"
  | "pointAtDoor"
  | "islandNoRoom"
  | "gapSmall"
  | "fridgeNoRoom";

export interface RoomIssue {
  key: RoomIssueKey;
  /** Opening id or point name the issue is about (to show it next to its inputs). */
  about?: string;
  vars: { w?: WallIndex; a?: string; b?: string; name?: string; min?: number; max?: number };
  /** Warnings do not stop anything; errors mean part of the input is ignored. */
  warning?: boolean;
}

export type PointKey = "water" | "gas" | "fridge";

/**
 * Problems with the measurements, in the order of the inputs. `names`
 * gives each opening its display name ("Window 2") by id.
 */
export function roomIssues(state: KitchenState, dims: Dimensions, names: Record<string, string>, pointNames: Record<PointKey, string>): RoomIssue[] {
  const room = state.room;
  if (!room) return [];
  const out: RoomIssue[] = [];
  const frames = wallFrames(state);
  const [lo, hi] = ROOM_LIMITS.wall;
  frames.forEach((f) => {
    if (f.length < lo || f.length > hi) out.push({ key: "wallRange", vars: { w: f.index, min: lo, max: hi } });
  });
  if (state.layout === "P" && roomGap(state) < 2 * dims.baseDepth + 90) out.push({ key: "gapSmall", vars: { min: 2 * dims.baseDepth + 90 } });

  const byWall = new Map<number, RoomOpening[]>();
  for (const o of room.openings) {
    const f = frames[o.wall];
    const name = names[o.id] ?? o.id;
    if (!f) continue;
    if (o.width > f.length) out.push({ key: "openingTooWide", about: o.id, vars: { name, w: o.wall } });
    else if (o.at < 0 || o.at + o.width > f.length + 0.5) out.push({ key: "openingOutside", about: o.id, vars: { name, w: o.wall } });
    if (o.kind === "window") {
      const sill = o.sill ?? WINDOW_DEFAULT.sill;
      if (sill + (o.height ?? WINDOW_DEFAULT.height) > room.ceiling) out.push({ key: "windowAboveCeiling", about: o.id, vars: { name } });
      else if (sill < WORKTOP_HEIGHT) out.push({ key: "windowLow", about: o.id, vars: { name }, warning: true });
    }
    const list = byWall.get(o.wall) ?? [];
    for (const other of list) {
      if (o.at < other.at + other.width && o.at + o.width > other.at) {
        out.push({ key: "openingOverlap", about: o.id, vars: { a: names[other.id] ?? other.id, b: name, w: o.wall } });
      }
    }
    byWall.set(o.wall, [...list, o]);
  }

  for (const key of ["water", "gas", "fridge"] as PointKey[]) {
    const p = room[key];
    const f = p && frames[p.wall];
    if (!p || !f) continue;
    if (p.at < 0 || p.at > f.length) {
      out.push({ key: "pointOutside", about: key, vars: { name: pointNames[key], w: p.wall } });
      continue;
    }
    const door = room.openings.find((o) => o.kind === "door" && o.wall === p.wall && p.at > o.at - DOOR_CLEARANCE && p.at < o.at + o.width + DOOR_CLEARANCE);
    if (door) out.push({ key: "pointAtDoor", about: key, vars: { name: pointNames[key] } });
  }
  if (state.island && !measuredIsland(state, dims)) out.push({ key: "islandNoRoom", about: "island", vars: {} });
  if (state.fridge !== "none" && !measuredFridgeSlot(state, dims)) out.push({ key: "fridgeNoRoom", about: "fridge", vars: {}, warning: true });
  return out;
}

/* ------------------------------------------------------------------ */
/* Saved rooms                                                          */
/* ------------------------------------------------------------------ */

const num = (v: unknown, lo: number, hi: number, fallback?: number) =>
  typeof v === "number" && Number.isFinite(v) ? clamp(Math.round(v), lo, hi) : fallback;

/** A room restored from storage or a link: only well-formed values. */
export function sanitizeRoom(raw: unknown): RoomSpec | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const wall = (v: unknown): WallIndex | undefined => (v === 0 || v === 1 || v === 2 ? v : undefined);
  const point = (v: unknown) => {
    if (!v || typeof v !== "object") return undefined;
    const p = v as Record<string, unknown>;
    const w = wall(p.wall);
    const at = num(p.at, -1000, 1000);
    return w === undefined || at === undefined ? undefined : { wall: w, at };
  };
  const openings: RoomOpening[] = [];
  if (Array.isArray(r.openings)) {
    for (const v of r.openings.slice(0, 12)) {
      if (!v || typeof v !== "object") continue;
      const o = v as Record<string, unknown>;
      const w = wall(o.wall);
      const kind = o.kind === "door" || o.kind === "window" ? o.kind : undefined;
      const at = num(o.at, -1000, 1000);
      const width = num(o.width, 1, 1000);
      if (w === undefined || !kind || at === undefined || width === undefined) continue;
      const id = typeof o.id === "string" && /^[\w-]{1,20}$/.test(o.id) ? o.id : `o${openings.length}`;
      openings.push({
        id,
        kind,
        wall: w,
        at,
        width,
        ...(kind === "window" ? { sill: num(o.sill, 0, 400, WINDOW_DEFAULT.sill), height: num(o.height, 1, 400, WINDOW_DEFAULT.height) } : {}),
      });
    }
  }
  const size = Array.isArray(r.islandSize) && r.islandSize.length === 2 ? r.islandSize : undefined;
  const iL = size && num(size[0], ...ROOM_LIMITS.islandLength);
  const iW = size && num(size[1], ...ROOM_LIMITS.islandWidth);
  return {
    ceiling: num(r.ceiling, ...ROOM_LIMITS.ceiling, DEFAULT_CEILING)!,
    ...(num(r.gap, ...ROOM_LIMITS.gap) !== undefined ? { gap: num(r.gap, ...ROOM_LIMITS.gap) } : {}),
    ...(iL && iW ? { islandSize: [iL, iW] as [number, number] } : {}),
    openings,
    ...(point(r.water) ? { water: point(r.water) } : {}),
    ...(point(r.gas) ? { gas: point(r.gas) } : {}),
    ...(point(r.fridge) ? { fridge: point(r.fridge) } : {}),
    ...(r.unknown === true ? { unknown: true } : {}),
  };
}

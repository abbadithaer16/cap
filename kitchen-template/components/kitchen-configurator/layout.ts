/**
 * Cabinet runs and the cabinets on them, free of three.js so the edit panel
 * can use it without loading the 3D engine.
 *
 * Each wall run has a list of base cabinets and a list of wall cabinets,
 * placed side by side from the start of its free span (after blind corners,
 * the fridge and the tall unit). Until the visitor edits a run, the lists
 * come from the automatic layout (about 60 cm modules, the sink and the
 * hob with its hood, fillers). "filler" units are plain panels: the free
 * space a wider cabinet can take.
 */
import { FRIDGE_STEEL_SLOT, fridgeFit, islandMaxLength, islandSlot } from "./fit";
import { measuredIslandUnits, measuredRuns } from "./room";
import type { AccessoryTarget, Dimensions, KitchenState, LayoutId, PlannerConfig, PlannerStyle, RunCabinets, RunKey, SinkSpec, Unit, WallIndex } from "./types";

export type WallRunKey = Exclude<RunKey, "island">;
export type Zone = "base" | "wall";

/** Runs present in each layout, in order. */
export const RUN_KEYS: Record<LayoutId, WallRunKey[]> = { I: ["main"], L: ["main", "side"], U: ["main", "side", "side2"], P: ["main", "side"] };

/**
 * A stretch of a measured run kept free of cabinets: a door (and its
 * clearance), a window (wall cabinets and backsplash only), the fridge or
 * tall unit, or a corner left free for a door. Cabinets skip over it.
 */
export interface RunBlock {
  u0: number;
  u1: number;
  base: boolean;
  wall: boolean;
  splash: boolean;
  kind: "door" | "window" | "fridge" | "tall" | "corner";
}

/** A straight cabinet run along a wall. Positions in cm along the run (u). */
export interface RunDef {
  key: WallRunKey;
  /** Run frame: rotation about y and origin (x, z) in room cm. */
  angle: number;
  x: number;
  z: number;
  base: [number, number];
  wall: [number, number];
  cornerStart?: boolean;
  cornerEnd?: boolean;
  wallAtStart?: boolean;
  wallAtEnd?: boolean;
  exposedStart?: boolean;
  exposedEnd?: boolean;
  tall?: [number, number];
  fridge?: { slot: [number, number]; kind: "steel" | "integrated" };
  /** Preferred position of the hob / sink in the automatic layout, 0..1 */
  hob?: number;
  sink?: number;
  worktop: [number, number];
  splash: [number, number];
  main?: boolean;
  /** Measured rooms (room.ts): stretches kept free, and the cabinets that fit the room exactly. */
  blocks?: RunBlock[];
  auto?: { base: Unit[]; wall: Unit[] };
  wallIndex?: WallIndex;
}

export const DEFAULT_SINK: SinkSpec = { size: "single60", material: "steel", tap: "chrome" };
/** Remainders of the automatic layout use these widths. */
const STANDARD_WIDTHS = [45, 40, 30];

export function runDefs(state: KitchenState, dims: Dimensions): RunDef[] {
  if (state.room) return measuredRuns(state, dims);
  const D = dims.baseDepth;
  const WD = dims.wallDepth;
  const M = dims.module;
  const [A, B, C] = state.walls;
  const fit = fridgeFit(state, dims);
  const fridge = fit.slot && state.fridge !== "none" ? { slot: fit.slot, kind: state.fridge } : undefined;

  if (state.layout === "I") {
    const tall = !fridge && A >= 260;
    const end = tall ? A - M : A;
    return [
      {
        key: "main",
        angle: 0,
        x: 0,
        z: 0,
        base: [0, end],
        wall: [0, end],
        exposedStart: true,
        exposedEnd: true,
        tall: tall ? [A - M, A] : undefined,
        fridge,
        sink: 0.2,
        hob: 0.8,
        worktop: [0, end],
        splash: [0, end],
        main: true,
      },
    ];
  }
  if (state.layout === "L") {
    const tall = !fridge && A >= 280;
    const end = tall ? A - M : A;
    return [
      {
        key: "main",
        angle: 0,
        x: 0,
        z: 0,
        base: [0, end],
        wall: [0, end],
        cornerStart: true,
        wallAtStart: true,
        exposedEnd: true,
        tall: tall ? [A - M, A] : undefined,
        fridge,
        hob: 0.5,
        worktop: [0, end],
        splash: [0, end],
        main: true,
      },
      {
        key: "side",
        angle: Math.PI / 2,
        x: 0,
        z: B,
        base: [0, B - D],
        wall: [0, B - WD],
        exposedStart: true,
        sink: 0.45,
        worktop: [0, B - D - 2],
        splash: [0, B - 1],
      },
    ];
  }
  const tall = C >= 260;
  const end = tall ? C - M : C;
  return [
    {
      key: "main",
      angle: 0,
      x: 0,
      z: 0,
      base: [0, A],
      wall: [0, A],
      cornerStart: true,
      cornerEnd: true,
      wallAtStart: true,
      wallAtEnd: true,
      fridge,
      sink: 0.5,
      worktop: [0, A],
      splash: [0, A],
      main: true,
    },
    {
      key: "side",
      angle: Math.PI / 2,
      x: 0,
      z: B,
      base: [0, B - D],
      wall: [0, B - WD],
      exposedStart: true,
      hob: 0.5,
      worktop: [0, B - D - 2],
      splash: [0, B - 1],
    },
    {
      key: "side2",
      angle: -Math.PI / 2,
      x: A,
      z: 0,
      base: [D, end],
      wall: [WD, end],
      exposedEnd: true,
      tall: tall ? [C - M, C] : undefined,
      worktop: [D + 2, end],
      splash: [1, end],
    },
  ];
}

const fridgeAtStart = (run: RunDef, s: number) => !!run.fridge && run.fridge.slot[0] <= s + 0.5;

/** Free stretch for base cabinets: the run minus blind corners and the fridge (a block in measured rooms). */
export function baseSpan(run: RunDef, dims: Dimensions): [number, number] {
  const [s, e] = run.base;
  let f0 = run.cornerStart ? s + dims.baseDepth : s;
  let f1 = run.cornerEnd ? e - dims.baseDepth : e;
  if (run.fridge && !run.blocks) {
    if (fridgeAtStart(run, f0)) f0 = Math.max(f0, run.fridge.slot[1]);
    else f1 = Math.min(f1, run.fridge.slot[0]);
  }
  return [f0, f1];
}

/** Free stretch for wall cabinets: the run minus the wall corners and the fridge. */
export function wallSpan(run: RunDef, dims: Dimensions): [number, number] {
  const [s, e] = run.wall;
  let w0 = run.cornerStart ? s + dims.wallDepth : s;
  let w1 = run.cornerEnd ? e - dims.wallDepth : e;
  if (run.fridge && !run.blocks) {
    if (fridgeAtStart(run, w0)) w0 = Math.max(w0, run.fridge.slot[1]);
    else w1 = Math.min(w1, run.fridge.slot[0]);
  }
  return [w0, w1];
}

/** Blocked stretches of a zone inside its span, sorted and merged (measured rooms only). */
export function zoneBlocks(run: RunDef, zone: Zone, dims: Dimensions): [number, number][] {
  if (!run.blocks?.length) return [];
  const [f0, f1] = zone === "base" ? baseSpan(run, dims) : wallSpan(run, dims);
  const list = run.blocks
    .filter((b) => b[zone])
    .map((b): [number, number] => [Math.max(f0, b.u0), Math.min(f1, b.u1)])
    .filter(([a, b]) => b - a > 0.05)
    .sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const r of list) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1] + 0.05) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  return out;
}

/** Room for cabinets in a zone: its span minus the blocked stretches, cm. */
export function zoneRoom(run: RunDef, zone: Zone, dims: Dimensions): number {
  const [f0, f1] = zone === "base" ? baseSpan(run, dims) : wallSpan(run, dims);
  return f1 - f0 - zoneBlocks(run, zone, dims).reduce((a, [b0, b1]) => a + b1 - b0, 0);
}

/* ------------------------------------------------------------------ */
/* Automatic layout                                                     */
/* ------------------------------------------------------------------ */

type CellKind = "module" | "filler" | "hob" | "sink" | "hood";
interface Cell {
  u0: number;
  u1: number;
  kind: CellKind;
}

function splitGap(u0: number, u1: number, M: number, fillerAtStart: boolean, out: Cell[]) {
  const len = u1 - u0;
  if (len <= 0.5) return;
  const n = Math.floor(len / M + 1e-6);
  let rest = len - n * M;
  const widths: number[] = Array.from({ length: n }, () => M);
  while (rest >= 30 - 1e-6) {
    const std = STANDARD_WIDTHS.find((w) => w <= rest + 1e-6) ?? 30;
    widths.push(std);
    rest -= std;
  }
  let u = u0;
  if (fillerAtStart && rest > 0.5) {
    out.push({ u0: u, u1: u + rest, kind: "filler" });
    u += rest;
  }
  for (const w of widths) {
    out.push({ u0: u, u1: u + w, kind: "module" });
    u += w;
  }
  if (!fillerAtStart && rest > 0.5) out.push({ u0: u, u1: u + rest, kind: "filler" });
}

/**
 * Fill [s, e] around reserved cells with ~60 cm modules and fillers. A
 * filler goes against a wall (or corner, fridge) when only one end has one.
 */
function layoutCells(s: number, e: number, reserved: Cell[], M: number, wallAtStart: boolean, wallAtEnd: boolean): Cell[] {
  const sorted = [...reserved].sort((a, b) => a.u0 - b.u0);
  const out: Cell[] = [];
  let cursor = s;
  for (let i = 0; i <= sorted.length; i++) {
    const next = sorted[i] ?? null;
    const startIsWall = cursor === s && wallAtStart;
    const endIsWall = !next && wallAtEnd;
    splitGap(cursor, next ? next.u0 : e, M, startIsWall && !endIsWall, out);
    if (next) {
      out.push(next);
      cursor = next.u1;
    }
  }
  return out;
}

/** A module-aligned slot of width M inside [f0, f1], away from `taken`. */
function pickSlot(f0: number, f1: number, frac: number, M: number, taken: Cell[]): number | null {
  const count = Math.floor((f1 - f0) / M + 1e-6);
  if (count < 1) return null;
  const k = Math.round(frac * (count - 1));
  for (let d = 0; d < count * 2; d++) {
    const kk = k + (d % 2 === 0 ? d / 2 : -(d + 1) / 2);
    if (kk < 0 || kk >= count) continue;
    const u = f0 + kk * M;
    const clash = taken.some((t) => u < t.u1 + M * 0.99 && u + M > t.u0 - M * 0.99);
    if (!clash) return u;
  }
  return null;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

/** Whether the free span has a wall, corner or the fridge at each end. */
function spanEnds(run: RunDef, [f0, f1]: [number, number]) {
  const fridgeStart = !!run.fridge && run.fridge.slot[1] <= f0 + 0.5;
  const fridgeEnd = !!run.fridge && run.fridge.slot[0] >= f1 - 0.5;
  return {
    start: !!(run.cornerStart || run.wallAtStart || fridgeStart),
    end: !!(run.cornerEnd || run.wallAtEnd || fridgeEnd || run.tall),
  };
}

/** Sink and hob slots of the automatic layout (also used to align the hood). */
function autoAppliances(run: RunDef, dims: Dimensions) {
  const M = dims.module;
  const [f0, f1] = baseSpan(run, dims);
  const cells: Cell[] = [];
  if (run.sink !== undefined) {
    const u = pickSlot(f0, f1, run.sink, M, cells);
    if (u !== null) cells.push({ u0: u, u1: u + M, kind: "sink" });
  }
  if (run.hob !== undefined) {
    const u = pickSlot(f0, f1, run.hob, M, cells);
    if (u !== null) cells.push({ u0: u, u1: u + M, kind: "hob" });
  }
  return cells;
}

/** The automatic base cabinets of a run (with fillers), as an editable list. */
export function autoBase(run: RunDef, dims: Dimensions): Unit[] {
  if (run.auto) return run.auto.base.map((u) => ({ ...u }));
  const [f0, f1] = baseSpan(run, dims);
  const ends = spanEnds(run, [f0, f1]);
  const cells = layoutCells(f0, f1, autoAppliances(run, dims), dims.module, ends.start, ends.end);
  const hob = cells.findIndex((c) => c.kind === "hob");
  return cells.map((c, i): Unit => {
    const w = round1(c.u1 - c.u0);
    const id = `a${i}`;
    if (c.kind === "filler") return { id, w, kind: "filler" };
    if (c.kind === "sink") return { id, w, kind: "sink", sink: { ...DEFAULT_SINK } };
    if (c.kind === "hob") return { id, w, kind: "appliance", appliance: "oven", hob: "gas60" };
    if (hob >= 0 && Math.abs(i - hob) === 1 && w >= 40) return { id, w, kind: "drawer3" };
    return { id, w, kind: w >= 80 ? "door2" : "door" };
  });
}

/** The automatic wall cabinets of a run, with the hood above the hob. */
export function autoWall(run: RunDef, dims: Dimensions): Unit[] {
  if (run.auto) return run.auto.wall.map((u) => ({ ...u }));
  const [w0, w1] = wallSpan(run, dims);
  const hob = autoAppliances(run, dims).find((c) => c.kind === "hob");
  const reserved: Cell[] = hob && hob.u0 >= w0 - 0.5 && hob.u1 <= w1 + 0.5 ? [{ u0: hob.u0, u1: hob.u1, kind: "hood" }] : [];
  const ends = spanEnds(run, [w0, w1]);
  const cells = layoutCells(w0, w1, reserved, dims.module, ends.start, ends.end);
  return cells.map((c, i): Unit => {
    const w = round1(c.u1 - c.u0);
    const id = `w${i}`;
    if (c.kind === "filler") return { id, w, kind: "filler" };
    if (c.kind === "hood") return { id, w, kind: "appliance", hood: "hidden" };
    return { id, w, kind: w >= 80 ? "door2" : "door" };
  });
}

/** Automatic island cabinets: 60 cm modules, drawers in the middle. */
export function autoIsland(n: number, M: number): Unit[] {
  return Array.from({ length: n }, (_, i): Unit => {
    const inner = i > 0 && i < n - 1;
    const drawers = n === 2 ? i === 1 : inner;
    return { id: `i${i}`, w: M, kind: drawers ? "drawer3" : "door" };
  });
}

/* ------------------------------------------------------------------ */
/* Placement                                                            */
/* ------------------------------------------------------------------ */

export interface PlacedUnit {
  unit: Unit;
  /** Index in the run's list (handle side alternates with it). */
  index: number;
  u0: number;
  u1: number;
}

/** Id of the free space after the last cabinet. */
export const END_ID = "_end";

/** Ids of the free stretches left before a block (measured rooms); they cannot be selected. */
export const GAP_ID = "_gap";

/**
 * Side by side from the start of the span, skipping blocked stretches; what
 * is left becomes free space at the end. A cabinet that does not fit before
 * a block goes after it (the space before it stays free).
 */
export function place(units: Unit[], [f0, f1]: [number, number], blocks: [number, number][] = []): PlacedUnit[] {
  const out: PlacedUnit[] = [];
  let u = f0;
  let gaps = 0;
  const skip = (w: number) => {
    for (const [b0, b1] of blocks) {
      if (u >= b1 - 0.5) continue;
      if (u + w > b0 + 0.5) {
        if (b0 - u > 0.5) out.push({ unit: { id: `${GAP_ID}${gaps++}`, w: round1(b0 - u), kind: "filler" }, index: -1, u0: u, u1: b0 });
        u = Math.max(u, b1);
      }
    }
  };
  units.forEach((unit, index) => {
    skip(unit.w);
    if (u + unit.w > f1 + 0.5) return;
    out.push({ unit, index, u0: u, u1: u + unit.w });
    u += unit.w;
  });
  if (blocks.length) skip(f1 - u + 1);
  if (f1 - u > 0.5) out.push({ unit: { id: END_ID, w: round1(f1 - u), kind: "filler" }, index: units.length, u0: u, u1: f1 });
  return out;
}

/** A run's cabinets of one zone, placed (with the measured room's blocks). */
export function placeZone(units: Unit[], run: RunDef, zone: Zone, dims: Dimensions): PlacedUnit[] {
  return place(units, zone === "base" ? baseSpan(run, dims) : wallSpan(run, dims), zoneBlocks(run, zone, dims));
}

/** Every cabinet of the list finds a place on the run. */
function placesAll(list: Unit[], run: RunDef | undefined, zone: Zone, dims: Dimensions) {
  if (!run?.blocks) return true;
  const placed = placeZone(list, run, zone, dims);
  return list.every((u) => placed.some((p) => p.unit === u));
}

export const sumW = (units: Unit[]) => units.reduce((a, u) => a + u.w, 0);

/** Base and wall cabinets of a run: the visitor's lists, or the automatic ones. */
export function runUnits(state: KitchenState, run: RunDef, dims: Dimensions) {
  const c = state.cabinets?.[run.key];
  return {
    base: c?.base ?? autoBase(run, dims),
    wall: c?.wall ?? autoWall(run, dims),
    custom: { base: !!c?.base, wall: !!c?.wall },
  };
}

/** Island cabinets (visitor's list when it fits, else automatic). */
export function islandUnits(state: KitchenState, dims: Dimensions): Unit[] {
  const slot = islandSlot(state, dims);
  if (!slot) return [];
  const custom = state.cabinets?.island?.base;
  if (custom?.length && Math.abs(sumW(custom) - slot.length) < 0.5) return custom;
  return state.room ? measuredIslandUnits(slot.length) : autoIsland(slot.n, dims.module);
}

/* ------------------------------------------------------------------ */
/* Selection and edits                                                  */
/* ------------------------------------------------------------------ */

/** What the visitor tapped: a cabinet in a list, a tall unit, a corner or the fridge. */
export interface Selection {
  run: RunKey;
  zone: Zone | "tall" | "cornerStart" | "cornerEnd" | "fridge";
  /** Unit id for base / wall lists. */
  id?: string;
}

export const selectionKey = (s: Selection) => `${s.run}|${s.zone}|${s.id ?? ""}`;
export function parseSelection(key: string): Selection {
  const [run, zone, id] = key.split("|");
  return { run: run as RunKey, zone: zone as Selection["zone"], id: id || undefined };
}

/** Everything the panel needs about the selected cabinet. */
export interface SelectedInfo {
  sel: Selection;
  unit: Unit;
  /** The list it belongs to (base / wall / island) and its span. */
  list?: Unit[];
  span?: [number, number];
  /** Free space on this run: fillers plus what is left at the end, cm. */
  free: number;
  run?: RunDef;
}

/** The list a selection belongs to, its span and the room for cabinets on it (span minus blocks). */
function listFor(state: KitchenState, sel: Selection, dims: Dimensions): { list: Unit[]; span: [number, number]; room: number; run?: RunDef } | null {
  if (sel.run === "island") {
    const slot = islandSlot(state, dims);
    if (!slot) return null;
    const max = islandMaxLength(state, dims);
    return { list: islandUnits(state, dims), span: [0, max], room: max };
  }
  const run = runDefs(state, dims).find((r) => r.key === sel.run);
  if (!run || (sel.zone !== "base" && sel.zone !== "wall")) return run ? { list: [], span: [0, 0], room: 0, run } : null;
  const units = runUnits(state, run, dims);
  const zone = sel.zone;
  return { list: zone === "base" ? units.base : units.wall, span: zone === "base" ? baseSpan(run, dims) : wallSpan(run, dims), room: zoneRoom(run, zone, dims), run };
}

const freeSpace = (list: Unit[], room: number) => room - sumW(list) + list.filter((u) => u.kind === "filler").reduce((a, u) => a + u.w, 0);

export function selectedInfo(state: KitchenState, sel: Selection, dims: Dimensions): SelectedInfo | null {
  const found = listFor(state, sel, dims);
  if (!found) return null;
  const { list, span, room, run } = found;
  if (sel.zone === "base" || sel.zone === "wall") {
    let unit = list.find((u) => u.id === sel.id);
    if (!unit && sel.id === END_ID) {
      const rest = room - sumW(list);
      if (rest > 0.5) unit = { id: END_ID, w: round1(rest), kind: "filler" };
    }
    if (!unit) return null;
    return { sel, unit, list, span, free: freeSpace(list, room), run };
  }
  const c = state.cabinets?.[sel.run];
  if (sel.zone === "tall") return run?.tall ? { sel, unit: c?.tall ?? { id: "tall", w: run.tall[1] - run.tall[0], kind: "pantry" }, free: 0, run } : null;
  if (sel.zone === "cornerStart" || sel.zone === "cornerEnd") {
    const has = sel.zone === "cornerStart" ? run?.cornerStart : run?.cornerEnd;
    return has ? { sel, unit: c?.[sel.zone] ?? { id: sel.zone, w: dims.baseDepth, kind: "corner" }, free: 0, run } : null;
  }
  if (sel.zone === "fridge") return run?.fridge ? { sel, unit: { id: "fridge", w: run.fridge.slot[1] - run.fridge.slot[0], kind: "filler" }, free: 0, run } : null;
  return null;
}

export type EditResult = { state: KitchenState; id?: string } | { error: { need: number; free: number } };

/** Store a run list in state.cabinets (copy-on-write). */
function withList(state: KitchenState, run: RunKey, zone: Zone, list: Unit[]): KitchenState {
  const cabinets = { ...(state.cabinets ?? {}) };
  cabinets[run] = { ...(cabinets[run] ?? {}), [zone]: list };
  return { ...state, cabinets };
}

function withRunExtra(state: KitchenState, run: RunKey, key: "tall" | "cornerStart" | "cornerEnd", unit: Unit): KitchenState {
  const cabinets = { ...(state.cabinets ?? {}) };
  cabinets[run] = { ...(cabinets[run] ?? {}), [key]: unit };
  return { ...state, cabinets };
}

/** Merge neighbouring fillers and drop tiny ones. */
function tidy(list: Unit[]): Unit[] {
  const out: Unit[] = [];
  for (const u of list) {
    const prev = out[out.length - 1];
    if (u.kind === "filler" && prev?.kind === "filler") prev.w = round1(prev.w + u.w);
    else out.push({ ...u });
  }
  return out.filter((u) => u.kind !== "filler" || u.w >= 0.5);
}

/**
 * Change one cabinet. A new width takes free space from what is left at
 * the end of the run first, then from fillers after the cabinet, then
 * before it. Returns an error (nothing applied) when the run is too short.
 */
export function editUnit(state: KitchenState, sel: Selection, dims: Dimensions, change: (u: Unit) => Unit): EditResult {
  if (sel.zone === "tall" || sel.zone === "cornerStart" || sel.zone === "cornerEnd") {
    const info = selectedInfo(state, sel, dims);
    if (!info) return { state };
    return { state: withRunExtra(state, sel.run, sel.zone, change(info.unit)) };
  }
  if (sel.zone !== "base" && sel.zone !== "wall") return { state };
  const found = listFor(state, sel, dims);
  if (!found) return { state };
  const room = found.room;
  let list = found.list.map((u) => ({ ...u }));
  let idx = list.findIndex((u) => u.id === sel.id);
  if (idx < 0 && sel.id === END_ID) {
    // Free space at the end: make it a real filler first.
    const rest = round1(room - sumW(list));
    if (rest < 0.5) return { state };
    list.push({ id: END_ID, w: rest, kind: "filler" });
    idx = list.length - 1;
  }
  if (idx < 0) return { state };
  const before = list[idx];
  const after = change({ ...before });
  const delta = round1(after.w - before.w);
  if (delta > 0) {
    const trailing = room - sumW(list);
    let need = delta - Math.max(0, trailing);
    if (need > 0.01) {
      const order = [...list.keys()].filter((j) => j > idx).concat([...list.keys()].filter((j) => j < idx).reverse());
      for (const j of order) {
        if (need <= 0.01) break;
        if (list[j].kind !== "filler") continue;
        const take = Math.min(need, list[j].w);
        list[j] = { ...list[j], w: round1(list[j].w - take) };
        need -= take;
      }
      if (need > 0.01) return { error: { need: delta, free: round1(freeSpace(found.list, room)) } };
    }
  }
  const id = after.id === END_ID ? `u${Date.now().toString(36)}` : after.id;
  list[idx] = { ...after, id };
  list = tidy(list);
  if (sel.run === "island" && !state.room) list = list.filter((u) => u.kind !== "filler");
  // Measured rooms: every cabinet must still find a place between the doors and the fridge.
  if (!placesAll(list, found.run, sel.zone, dims)) return { error: { need: delta, free: round1(freeSpace(found.list, room)) } };
  return { state: withList(state, sel.run, sel.zone, list), id };
}

/** Replace a cabinet with free space of the same width (neighbours stay put). */
export function removeUnit(state: KitchenState, sel: Selection, dims: Dimensions): KitchenState {
  if (sel.zone !== "base" && sel.zone !== "wall") return state;
  const found = listFor(state, sel, dims);
  if (!found) return state;
  if (sel.run === "island" && !state.room) {
    const list = found.list.filter((u) => u.id !== sel.id);
    return list.length && sumW(list) >= dims.module ? withList(state, "island", "base", list) : state;
  }
  const list = found.list.map((u) => (u.id === sel.id ? { id: u.id, w: u.w, kind: "filler" as const } : u));
  return withList(state, sel.run, sel.zone, tidy(list));
}

/**
 * Put a cabinet of width `w` at the start of a free space; the rest stays
 * free, so the cabinets after it do not move.
 */
export function addInSpace(state: KitchenState, sel: Selection, dims: Dimensions, w: number, kind: Unit["kind"]): { state: KitchenState; id: string } | null {
  if (sel.zone !== "base" && sel.zone !== "wall") return null;
  const found = listFor(state, sel, dims);
  if (!found) return null;
  const list = found.list.map((u) => ({ ...u }));
  let idx = list.findIndex((u) => u.id === sel.id);
  if (idx < 0 && sel.id === END_ID) {
    const rest = round1(found.room - sumW(list));
    if (rest < w - 0.01) return null;
    list.push({ id: END_ID, w: rest, kind: "filler" });
    idx = list.length - 1;
  }
  const space = list[idx];
  if (!space || space.kind !== "filler" || space.w < w - 0.01) return null;
  const id = `u${Date.now().toString(36)}`;
  const rest = round1(space.w - w);
  list.splice(idx, 1, { id, w, kind }, ...(rest >= 0.5 ? [{ id: `f${id}`, w: rest, kind: "filler" as const }] : []));
  const next = tidy(list.filter((u) => u.id !== END_ID));
  if (!placesAll(next, found.run, sel.zone, dims)) return null;
  return { state: withList(state, sel.run, sel.zone, next), id };
}

const UNIT_KINDS = new Set(["door", "door2", "drawer2", "drawer3", "drawer4", "open", "sink", "appliance", "glass", "lift", "pantry", "ovenTower", "corner", "filler"]);

function cleanUnit(raw: unknown): Unit | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || r.id.length > 40 || typeof r.kind !== "string" || !UNIT_KINDS.has(r.kind)) return null;
  // Fillers can be a centimetre or two (cabinets fitted exactly to a measured wall).
  const min = r.kind === "filler" ? 0.5 : 5;
  if (typeof r.w !== "number" || !Number.isFinite(r.w) || r.w < min || r.w > 300) return null;
  return r as unknown as Unit;
}

/** Cabinets restored from storage: keep only well-formed lists. */
export function sanitizeCabinets(raw: unknown): KitchenState["cabinets"] {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Partial<Record<RunKey, RunCabinets>> = {};
  for (const key of ["main", "side", "side2", "island"] as RunKey[]) {
    const r = (raw as Record<string, unknown>)[key] as Record<string, unknown> | undefined;
    if (!r || typeof r !== "object") continue;
    const c: RunCabinets = {};
    for (const zone of ["base", "wall"] as const) {
      const list = r[zone];
      if (!Array.isArray(list)) continue;
      const units = list.map(cleanUnit);
      if (units.every(Boolean)) c[zone] = units as Unit[];
    }
    for (const extra of ["tall", "cornerStart", "cornerEnd"] as const) {
      const u = cleanUnit(r[extra]);
      if (u) c[extra] = u;
    }
    out[key] = c;
  }
  return out;
}

/** Largest standard width that fits a free space, for "add a cabinet". */
export function widthForSpace(space: number, planner: PlannerConfig) {
  return [...planner.widths].sort((a, b) => b - a).find((w) => w <= space + 0.01) ?? null;
}

/* ------------------------------------------------------------------ */
/* Keeping edited runs valid                                            */
/* ------------------------------------------------------------------ */

/** Fill a large leftover with doors so a longer wall does not end in a blank panel. */
function topUp(list: Unit[], room: number, M: number): Unit[] {
  const out = [...list];
  let rest = room;
  let k = 0;
  while (rest >= 30 - 0.01) {
    const w = rest >= M ? M : (STANDARD_WIDTHS.find((s) => s <= rest + 0.01) ?? 30);
    out.push({ id: `t${Date.now().toString(36)}${k++}`, w, kind: "door" });
    rest -= w;
  }
  return out;
}

/** Shrink fillers so the list fits `room`; null if the cabinets alone are too long. */
function squeeze(list: Unit[], room: number): Unit[] | null {
  let over = sumW(list) - room;
  if (over <= 0.5) return list;
  const out = list.map((u) => ({ ...u }));
  for (let j = out.length - 1; j >= 0 && over > 0.5; j--) {
    if (out[j].kind !== "filler") continue;
    const take = Math.min(over, out[j].w);
    out[j].w = round1(out[j].w - take);
    over -= take;
  }
  return over > 0.5 ? null : tidy(out);
}

/**
 * After a change of layout, walls, fridge or island: keep each edited list
 * that still fits (topping up a longer run), otherwise go back to the
 * automatic layout for that run. Returns the runs that were reset.
 */
export function normalizeCabinets(state: KitchenState, dims: Dimensions): { state: KitchenState; reset: RunKey[] } {
  if (!state.cabinets) return { state, reset: [] };
  const reset: RunKey[] = [];
  const cabinets: Partial<Record<RunKey, RunCabinets>> = {};
  const runs = runDefs(state, dims);
  for (const run of runs) {
    const c = state.cabinets[run.key];
    if (!c) continue;
    const next: RunCabinets = { ...c };
    for (const zone of ["base", "wall"] as const) {
      const list = c[zone];
      if (!list) continue;
      const room = zoneRoom(run, zone, dims);
      const fitted = squeeze(list, room);
      const topped = fitted && topUp(fitted, room - sumW(fitted), dims.module);
      if (!topped || !placesAll(topped, run, zone, dims)) {
        delete next[zone];
        if (!reset.includes(run.key)) reset.push(run.key);
        continue;
      }
      next[zone] = topped;
    }
    cabinets[run.key] = next;
  }
  const island = state.cabinets.island;
  if (island?.base) {
    if (sumW(island.base) <= islandMaxLength(state, dims) + 0.5) cabinets.island = island;
    else reset.push("island");
  }
  return { state: { ...state, cabinets }, reset };
}

/**
 * A brand kitchen's cabinet options on top of the automatic layout. Widths
 * never change, so the result always fits; only the lists it touches are
 * stored (the rest keep following the walls).
 */
export function applyPlannerStyle(state: KitchenState, dims: Dimensions, style: PlannerStyle | undefined, planner: PlannerConfig): KitchenState {
  if (!style) return state;
  // Skip anything the brand has hidden in the catalogue.
  const has = (list: { id: string }[], id: string | undefined) => id === undefined || list.some((o) => o.id === id);
  const wanted = style.glassUppers;
  style = {
    glassUppers:
      wanted && has(planner.wall, "glass") && has(planner.glass, wanted.glass.type) && has(planner.frames, wanted.glass.frame) ? wanted : undefined,
    hood: has(planner.hoods, style.hood) ? style.hood : undefined,
    sink: style.sink && {
      material: has(planner.sinkMaterials, style.sink.material) ? style.sink.material : undefined,
      tap: has(planner.taps, style.sink.tap) ? style.sink.tap : undefined,
    },
    tall: has(planner.tall, style.tall) ? style.tall : undefined,
    tallGlass:
      style.tallGlass && has(planner.glass, style.tallGlass.type) && has(planner.frames, style.tallGlass.frame) ? style.tallGlass : undefined,
    openUppers: has(planner.wall, "open") ? style.openUppers : undefined,
  };
  if (style.sink) style.sink = Object.fromEntries(Object.entries(style.sink).filter(([, v]) => v)) as PlannerStyle["sink"];
  let next = state;
  for (const run of runDefs(state, dims)) {
    const units = runUnits(next, run, dims);
    let changed = false;
    const base = units.base.map((u) => {
      if (u.kind !== "sink" || !style.sink) return u;
      changed = true;
      return { ...u, sink: { ...(u.sink ?? DEFAULT_SINK), ...style.sink } };
    });
    if (changed) next = withList(next, run.key, "base", base);

    changed = false;
    const doors = units.wall.filter((u) => u.kind === "door" || u.kind === "door2");
    const glassIds = new Set<string>();
    const g = style.glassUppers;
    // Open shelves at the free ends of the run (before glass, which then takes the next doors).
    const openIds = new Set<string>();
    if (style.openUppers === "exposed") {
      const real = units.wall.filter((u) => u.kind !== "filler");
      const ends = [run.exposedStart ? real[0] : undefined, run.exposedEnd && !run.tall ? real[real.length - 1] : undefined];
      for (const u of ends) if (u && (u.kind === "door" || u.kind === "door2")) openIds.add(u.id);
    }
    if (g && (g.where === "all" || (g.where === "main" && run.main) || g.where === "ends")) {
      const free = doors.filter((u) => !openIds.has(u.id));
      const pick = g.where === "ends" ? (free.length > 2 ? [free[0], free[free.length - 1]] : free.slice(-1)) : free;
      for (const u of pick) glassIds.add(u.id);
    }
    const wall = units.wall.map((u): Unit => {
      if (openIds.has(u.id)) {
        changed = true;
        return { ...u, kind: "open", accessory: null };
      }
      if (glassIds.has(u.id)) {
        changed = true;
        return { ...u, kind: "glass", glass: { ...g!.glass } };
      }
      if (u.kind === "appliance" && style.hood && u.w >= 60 - 0.5) {
        changed = true;
        return { ...u, hood: style.hood };
      }
      return u;
    });
    if (changed) next = withList(next, run.key, "wall", wall);

    if (run.tall && style.tall) {
      const tall: Unit = { id: "tall", w: round1(run.tall[1] - run.tall[0]), kind: style.tall };
      if (style.tall === "glass") tall.glass = { ...(style.tallGlass ?? { type: "smoked", frame: "black", led: true }) };
      next = withRunExtra(next, run.key, "tall", tall);
    }
  }
  return next;
}

/** Free main-wall length needed for the steel fridge (re-exported for the panel). */
export const STEEL_FRIDGE_WIDTH = FRIDGE_STEEL_SLOT;

/** Free space narrower than this cannot be tapped. */
export const MIN_FREE_PICK = 15;

/** Every tappable cabinet, run by run (for previous / next in the panel). */
export function selectableKeys(state: KitchenState, dims: Dimensions): string[] {
  const keys: string[] = [];
  const tappable = (p: PlacedUnit) => p.index >= 0 && (p.unit.kind !== "filler" || p.u1 - p.u0 >= MIN_FREE_PICK);
  for (const run of runDefs(state, dims)) {
    const units = runUnits(state, run, dims);
    const k = (zone: Selection["zone"], id?: string) => keys.push(selectionKey({ run: run.key, zone, id }));
    if (run.cornerStart) k("cornerStart");
    for (const p of placeZone(units.base, run, "base", dims).filter(tappable)) k("base", p.unit.id);
    if (run.cornerEnd) k("cornerEnd");
    if (run.fridge) k("fridge");
    if (run.tall) k("tall");
    for (const p of placeZone(units.wall, run, "wall", dims).filter(tappable)) k("wall", p.unit.id);
  }
  if (state.island && islandSlot(state, dims)) {
    for (const u of islandUnits(state, dims)) keys.push(selectionKey({ run: "island", zone: "base", id: u.id }));
  }
  return keys;
}

/** Whether "Open" can show the inside of this cabinet. */
export function canOpen(sel: Pick<Selection, "zone">, unit: Unit): boolean {
  if (sel.zone === "base") return ["door", "door2", "drawer2", "drawer3", "drawer4", "sink"].includes(unit.kind);
  if (sel.zone === "wall") return ["door", "door2", "glass", "lift"].includes(unit.kind);
  if (sel.zone === "tall") return unit.kind === "pantry";
  if (sel.zone === "cornerStart" || sel.zone === "cornerEnd") return unit.accessory === "magicCorner";
  return false;
}

/** Which accessory groups (catalog.ts `on`) fit this cabinet. */
export function accessoryTargets(sel: Pick<Selection, "zone">, unit: Unit): AccessoryTarget[] {
  if (sel.zone === "base") {
    if (unit.kind === "door" || unit.kind === "door2") return ["base"];
    if (unit.kind === "sink") return ["sink"];
    if (unit.kind === "drawer2" || unit.kind === "drawer3" || unit.kind === "drawer4") return ["drawers"];
    return [];
  }
  if (sel.zone === "wall") return unit.kind === "door" || unit.kind === "door2" || unit.kind === "glass" ? ["wall"] : [];
  if (sel.zone === "tall") return unit.kind === "pantry" ? ["pantry"] : [];
  if (sel.zone === "cornerStart" || sel.zone === "cornerEnd") return ["corner"];
  return [];
}

/** Does the design have open shelves (an "open" cabinet on a wall or the island)? */
export function hasOpenShelves(state: KitchenState, dims: Dimensions): boolean {
  const open = (list: Unit[]) => list.some((u) => u.kind === "open");
  if (state.island && open(islandUnits(state, dims))) return true;
  return runDefs(state, dims).some((run) => {
    const u = runUnits(state, run, dims);
    return open(u.base) || open(u.wall);
  });
}

/**
 * Turns a KitchenState into geometry. Everything is built procedurally in
 * centimetres from the real cabinet proportions in `Dimensions`, then merged
 * into one BufferGeometry per material, so the cabinets, room and appliances
 * render in about twenty draw calls whatever the design.
 *
 * Coordinates (world, cm): x runs along the main wall, y is up, z points out
 * of the main wall into the room (towards the default camera).
 *
 * Each cabinet run is built in its own local frame: u along the run, y up,
 * v away from the wall (fronts face +v). A run matrix maps it into the world.
 *
 * Besides geometry, the plan returns anchor points (world cm) for everything
 * that is instanced or built elsewhere: pendants, spots, stools, the dining
 * table, plants and the small props on the worktop.
 */
import { BoxGeometry, BufferGeometry, CylinderGeometry, Matrix4, PlaneGeometry, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { ISLAND_OVERHANG, fridgeFit, islandSlot } from "./fit";
import { END_ID, MIN_FREE_PICK, canOpen, islandUnits, place, placeZone, runDefs, runUnits, selectionKey } from "./layout";
import { DOOR_HEIGHT, WINDOW_DEFAULT, fromCorner, openingRange, roomDims, roomGap, toU, wallFrames } from "./room";
import type { PlacedUnit, RunDef, Selection } from "./layout";
import { DEFAULT_SINK } from "./layout";
import type { AccessoryId, Dimensions, DoorStyleId, FrameId, GlassSpec, GlassType, HandleTypeId, HobId, KitchenState, SinkSize, SinkSpec, TapId, Unit } from "./types";

export type Zone = "upper" | "lower" | "island";

export type MatKey =
  | "frontUpper"
  | "frontLower"
  | "frontIsland"
  | "carcassUpper"
  | "carcassLower"
  | "carcassIsland"
  | "worktop"
  | "splash"
  | "handle"
  | "gola"
  | "steel"
  | "glass"
  | "basin"
  | "led"
  | "ledWash"
  | "wall"
  | "ceiling"
  | "frame"
  | "sky"
  | "glassClear"
  | "glassFrosted"
  | "glassFluted"
  | "glassSmoked"
  | "glassDecor"
  | "glassBlack"
  | "frameBlack"
  | "frameBronze"
  | "frameGold"
  | "frameSilver"
  | "frameChampagne"
  | "shelf"
  | "cabLed"
  | "cabGlow"
  | "granite"
  | "graniteBowl"
  | "tapChrome"
  | "tapBlack"
  | "tapGold";

/** Materials whose textures need continuous world-space UVs. */
const TEXTURED: ReadonlySet<MatKey> = new Set<MatKey>([
  "frontUpper",
  "frontLower",
  "frontIsland",
  "carcassUpper",
  "carcassLower",
  "carcassIsland",
  "worktop",
  "splash",
  "glassFluted",
  "granite",
  "shelf",
]);

/** Glass and frame materials of glass-door cabinets, by catalogue id. */
const GLASS_KEYS: Record<GlassType, MatKey> = {
  clear: "glassClear",
  frosted: "glassFrosted",
  fluted: "glassFluted",
  smoked: "glassSmoked",
  decorative: "glassDecor",
  black: "glassBlack",
};
const FRAME_KEYS: Record<FrameId, MatKey> = {
  black: "frameBlack",
  bronze: "frameBronze",
  gold: "frameGold",
  silver: "frameSilver",
  champagne: "frameChampagne",
};
const TAP_KEYS: Record<TapId, MatKey> = { chrome: "tapChrome", black: "tapBlack", gold: "tapGold" };
/** Bowls per sink size (the cabinet takes the sink's width). */
const SINK_BOWLS: Record<SinkSize, 1 | 2> = { single60: 1, single80: 1, double100: 2, double120: 2 };

/** A point in world centimetres plus a rotation about y (radians). */
export interface Placement {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface KitchenAnchors {
  /** y = bottom of the shade */
  pendants: Placement[];
  /** y = ceiling */
  spots: Placement[];
  /** Light pools: on the island under the pendants, on worktops under spots */
  pendantPools: Placement[];
  spotPools: Placement[];
  stools: Placement[];
  table: (Placement & { shape: "round" | "rect" }) | null;
  chairs: Placement[];
  floorPlant: Placement | null;
  herbs: Placement[];
  /** Pot on top of the wall units; local +z points away from the wall */
  trailing: Placement | null;
  coffee: Placement | null;
  kettle: Placement | null;
  board: Placement | null;
  bowl: Placement | null;
  /** Centre of the LED-lit run, for the night fill light */
  ledCenter: Placement | null;
}

/** Dimension lines and labels of a measured room (world cm), shown with "show sizes". */
export interface RoomDimensions {
  /** One per wall: the line along the floor in front of it, and where its label goes. */
  walls: { wall: number; a: [number, number, number]; b: [number, number, number]; at: [number, number, number]; cm: number }[];
  height: { a: [number, number, number]; b: [number, number, number]; at: [number, number, number]; cm: number } | null;
  /** Width of each window and door, in its middle. */
  openings: { kind: "window" | "door"; at: [number, number, number]; cm: number }[];
}

export interface KitchenPlan {
  geometries: Partial<Record<MatKey, BufferGeometry>>;
  /** Bounding box of the furniture, cm */
  bounds: { min: [number, number, number]; max: [number, number, number] };
  /** Floor area of the room, cm */
  room: { minX: number; maxX: number; maxZ: number };
  /** Outside point the window light shines from, cm */
  windowLight: [number, number, number];
  anchors: KitchenAnchors;
  /** Tap targets, one per cabinet (world cm, box in the run frame). */
  picks: PickBox[];
  /** Moving parts of the opened cabinet (empty when none is open). */
  openParts: OpenPart[];
  islandFits: boolean;
  fridgePlaced: boolean;
  /** Main wall length that would fit the chosen fridge, when it does not fit. */
  fridgeNeededWall: number | null;
  /** Top of the wall cabinets and tall units, cm (the camera frames up to here). */
  cabinetTop: number;
  /** Measured rooms only. */
  measure: RoomDimensions | null;
}

/** Box around one cabinet, for tapping it and drawing the selection frame. */
export interface PickBox {
  key: string;
  center: [number, number, number];
  size: [number, number, number];
  rotY: number;
  /** Accessory fitted inside (shown as a small icon on the cabinet). */
  accessory?: AccessoryId | null;
}

/**
 * A moving front of the opened cabinet (door leaf, drawer, pull-out, lift-up
 * door) with what moves with it. Geometry is relative to `pivot` (world cm).
 */
export interface OpenPart {
  geometries: Partial<Record<MatKey, BufferGeometry>>;
  pivot: [number, number, number];
  motion: { kind: "hinge"; axis: [number, number, number]; angle: number } | { kind: "slide"; dir: [number, number, number]; distance: number };
}

export interface BuildOptions {
  /** Fewer leaves, no trailing plant. */
  simple?: boolean;
  /** Selection key of the cabinet shown open (its fronts become OpenParts). */
  open?: string | null;
}

type Side = "start" | "end";

/** A run (see layout.ts) with its matrix into the world. */
interface RunSpec extends RunDef {
  m: Matrix4;
}

/** A worktop cell free for props, in run space. */
interface FreeCell {
  run: RunSpec;
  u0: number;
  u1: number;
  next: "sink" | "hob" | null;
}

const GAP = 0.2; // half of the 4 mm gap between fronts
/** Extra thickness of a thick island worktop (3 + 5 = 8 cm). */
const THICK_TOP = 5;
const DEFAULT_TALL_GLASS: GlassSpec = { type: "smoked", frame: "black", led: true };
const FRONT_T = 1.8; // front thickness
const PANEL_T = 1.8; // end panel thickness
const WINDOW = { width: 110, sill: 95, top: 215 };

/** An opening in a room wall, in the wall's frame (cm). Doors start at the floor. */
interface WallOpening {
  u0: number;
  u1: number;
  sill: number;
  top: number;
  door?: boolean;
}

const rotY = (angle: number, x: number, z: number) =>
  new Matrix4().makeRotationY(angle).setPosition(new Vector3(x, 0, z));

const v3 = new Vector3();
function toWorld(m: Matrix4, u: number, y: number, v: number, angle: number): Placement {
  v3.set(u, y, v).applyMatrix4(m);
  return { x: v3.x, y: v3.y, z: v3.z, rotY: angle };
}

export function buildKitchen(state: KitchenState, baseDims: Dimensions, options: BuildOptions = {}): KitchenPlan {
  // Measured rooms: wall cabinets and tall units follow the ceiling.
  const dims = roomDims(baseDims, state);
  const b = new Builder(dims, state.door, state.handle, !!state.shelf);
  const D = dims.baseDepth;
  const WD = dims.wallDepth;
  const H = dims.ceiling;
  const [A, B, C] = state.walls;
  const runs: RunSpec[] = runDefs(state, dims).map((r) => ({ ...r, m: rotY(r.angle, r.x, r.z) }));
  const picks: PickBox[] = [];
  const openParts: OpenPart[] = [];
  const open = options.open ?? null;

  const island = state.island ? islandSlot(state, dims) : null;
  const seated = !!island && state.seating !== "none";
  const islandFar = island ? island.z0 + island.depth + (seated ? ISLAND_OVERHANG + 45 : 2) : 0;
  const fit = fridgeFit(state, dims);
  const fridge = runs.find((r) => r.fridge)?.fridge;

  const anchors: KitchenAnchors = {
    pendants: [],
    spots: [],
    pendantPools: [],
    spotPools: [],
    stools: [],
    table: null,
    chairs: [],
    floorPlant: null,
    herbs: [],
    trailing: null,
    coffee: null,
    kettle: null,
    board: null,
    bowl: null,
    ledCenter: null,
  };
  const free: FreeCell[] = [];
  const wallSpots: { run: RunSpec; u: number }[] = [];
  const ledRanges: { run: RunSpec; u0: number; u1: number }[] = [];

  for (const run of runs) {
    const units = runUnits(state, run, dims);
    const base = placeZone(units.base, run, "base", dims);
    const wall = placeZone(units.wall, run, "wall", dims);
    buildRun(b, run, dims, { base, wall, extras: state.cabinets?.[run.key] }, { free, wallSpots, ledRanges, picks, openParts, open });
  }
  const thickIsland = !!island && state.islandTop === "thick";
  if (island) buildIsland(b, island, dims, seated, islandUnits(state, dims), { picks, openParts, open }, thickIsland);

  // LED strips under the wall units and the light they throw on the
  // backsplash and worktop (additive gradient planes).
  const top = dims.baseHeight + dims.worktop;
  const wb = dims.wallBottom;
  if (state.led !== "none") {
    for (const r of ledRanges) {
      b.zone = "upper";
      b.box(r.run.m, "led", r.u0 + 1, r.u1 - 1, wb - 0.5, wb - 0.1, WD - 7, WD - 5);
      b.plane(r.run.m, "ledWash", r.u0, r.u1, top + 0.3, wb - 0.6, 1.3, "vertical");
      b.plane(r.run.m, "ledWash", r.u0, r.u1, 1.3, 44, top + 0.12, "flat");
    }
    const main = ledRanges.filter((r) => r.run.main);
    const pick = main.length ? main : ledRanges;
    if (pick.length) {
      const r = pick.reduce((a, c) => (c.u1 - c.u0 > a.u1 - a.u0 ? c : a));
      anchors.ledCenter = toWorld(r.run.m, (r.u0 + r.u1) / 2, wb - 10, 30, r.run.angle);
    }
  }

  // Ceiling spots over the worktops, a few per run.
  if (state.spots) {
    for (const run of runs) {
      const [s, e] = run.base;
      const len = e - s;
      const count = Math.max(1, Math.min(3, Math.round(len / 140)));
      for (let i = 0; i < count; i++) {
        const u = s + (len * (i + 0.5)) / count;
        anchors.spots.push(toWorld(run.m, u, H - 0.2, 45, run.angle));
        anchors.spotPools.push(toWorld(run.m, u, top + 0.14, 38, run.angle));
      }
    }
    anchors.spots = anchors.spots.slice(0, 6);
    anchors.spotPools = anchors.spotPools.slice(0, 6);
  }

  // Island: stools, pendants, fruit bowl.
  if (island) {
    const top = dims.baseHeight + dims.worktop + (thickIsland ? THICK_TOP : 0);
    const L = island.length;
    const zTopCenter = island.z0 + (seated ? (island.depth + ISLAND_OVERHANG) / 2 : island.depth / 2);
    const islandHood = islandUnits(state, dims).some((u) => u.hob && u.hood === "island");
    if (state.pendant !== "none" && !islandHood) {
      for (let i = 0; i < island.pendants; i++) {
        const x = island.x0 + (L * (i + 0.5)) / island.pendants;
        anchors.pendants.push({ x, y: top + 78, z: zTopCenter, rotY: 0 });
        anchors.pendantPools.push({ x, y: top + 0.16, z: zTopCenter, rotY: 0 });
      }
    }
    if (seated) {
      for (let i = 0; i < island.stools; i++) {
        const x = island.x0 + (L * (i + 0.5)) / island.stools;
        anchors.stools.push({ x, y: 0, z: island.z0 + island.depth + 20, rotY: 0 });
      }
    }
    anchors.bowl = { x: island.x0 + L * 0.5 + (island.pendants === 2 ? 0 : L / 6), y: top, z: zTopCenter, rotY: 0.3 };
  } else if (state.seating !== "none") {
    // Dining table in the free floor area.
    let x: number;
    let z: number;
    if (state.layout === "I") {
      x = A / 2;
      z = D + 170;
    } else if (state.layout === "L") {
      x = Math.max(D + 190, (D + A) / 2 + 20);
      z = D + 165;
    } else if (state.layout === "P") {
      // Parallel: past the far end of the aisle (the view looks down it from the other end).
      x = -130;
      z = roomGap(state) / 2;
    } else {
      const innerW = A - 2 * D;
      const innerD = Math.min(B, C) - D;
      x = A / 2;
      z = innerW >= 260 && innerD >= 260 ? D + innerD / 2 + 10 : Math.max(B, C) + 120;
    }
    anchors.table = { x, y: 0, z, rotY: 0, shape: state.table };
    if (state.table === "rect") {
      for (const dx of [-35, 35]) {
        anchors.chairs.push({ x: x + dx, y: 0, z: z - 58, rotY: 0 });
        anchors.chairs.push({ x: x + dx, y: 0, z: z + 58, rotY: Math.PI });
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const a = Math.PI + (i * Math.PI * 2) / 3;
        anchors.chairs.push({ x: x + Math.sin(a) * 62, y: 0, z: z + Math.cos(a) * 62, rotY: a + Math.PI });
      }
    }
    anchors.bowl = { x, y: 76, z, rotY: 0 };
  }

  // Props on free worktop cells: herbs by the sink, board and kettle by the
  // hob, coffee machine on another free cell. Never on the sink or hob.
  const used = new Set<FreeCell>();
  const take = (pred: (c: FreeCell) => boolean) => {
    const c = free.find((f) => !used.has(f) && pred(f));
    if (c) used.add(c);
    return c;
  };
  const herbsCell = state.plants ? take((c) => c.next === "sink" && c.u1 - c.u0 >= 40) : undefined;
  if (herbsCell) {
    const count = herbsCell.u1 - herbsCell.u0 >= 55 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      anchors.herbs.push(toWorld(herbsCell.run.m, herbsCell.u0 + 10 + i * 14, top, 11, herbsCell.run.angle));
    }
  }
  if (state.props) {
    const hobCells = free.filter((c) => c.next === "hob" && !used.has(c));
    if (hobCells[0]) {
      used.add(hobCells[0]);
      const c = hobCells[0];
      anchors.board = toWorld(c.run.m, (c.u0 + c.u1) / 2, top, 30, c.run.angle);
    }
    if (hobCells[1]) {
      used.add(hobCells[1]);
      const c = hobCells[1];
      anchors.kettle = toWorld(c.run.m, (c.u0 + c.u1) / 2, top, 22, c.run.angle);
    }
    const coffee = take((c) => c.u1 - c.u0 >= 40 && c.next === null && !!c.run.main) ?? take((c) => c.u1 - c.u0 >= 40);
    if (coffee) anchors.coffee = toWorld(coffee.run.m, (coffee.u0 + coffee.u1) / 2, top, 18, coffee.run.angle);
    if (!anchors.kettle && anchors.board) {
      const k = take((c) => c.u1 - c.u0 >= 30);
      if (k) anchors.kettle = toWorld(k.run.m, (k.u0 + k.u1) / 2, top, 22, k.run.angle);
    }
    if (!anchors.bowl) {
      const c = take((f) => f.u1 - f.u0 >= 40);
      if (c) anchors.bowl = toWorld(c.run.m, (c.u0 + c.u1) / 2, top, 30, c.run.angle);
    }
  } else {
    anchors.bowl = null;
  }
  if (!state.props) anchors.bowl = null;

  // Trailing plant on top of the wall units of the main run.
  if (state.plants && !options.simple) {
    const spot = wallSpots.find((w) => w.run.main) ?? wallSpots[0];
    if (spot) {
      anchors.trailing = toWorld(spot.run.m, spot.u, dims.wallBottom + dims.wallHeight + PANEL_T, 17, spot.run.angle);
    }
  }

  // Room: walls (one with a window), ceiling.
  let maxZ = D + 2;
  if (state.layout === "L" || state.layout === "U") maxZ = Math.max(maxZ, B + PANEL_T);
  if (state.layout === "U") maxZ = Math.max(maxZ, C + PANEL_T);
  if (state.layout === "P") maxZ = Math.max(maxZ, roomGap(state));
  if (island) maxZ = Math.max(maxZ, islandFar);
  if (anchors.table) maxZ = Math.max(maxZ, anchors.table.z + (anchors.table.shape === "rect" ? 100 : 110));
  let minX = state.layout === "I" || state.layout === "P" ? -PANEL_T - 1 : 0;
  let maxX = state.layout === "U" ? A : (state.layout === "P" ? Math.max(A, B) : A) + PANEL_T + 1;
  if (island) {
    minX = Math.min(minX, island.x0 - 4);
    maxX = Math.max(maxX, island.x0 + island.length + 4);
  }
  if (anchors.table) {
    minX = Math.min(minX, anchors.table.x - 110);
    maxX = Math.max(maxX, anchors.table.x + 110);
  }

  const roomDepth = Math.max(maxZ + 110, state.layout === "I" ? 360 : 0, state.layout === "I" ? 0 : B + 240);
  let roomMinX: number;
  let roomMaxX: number;
  let windowAt = 0;
  let windowLight: [number, number, number] | null = null;
  let measure: RoomDimensions | null = null;
  if (state.room) {
    // The visitor's own walls, at their real lengths, with their windows and doors.
    const room = state.room;
    const frames = wallFrames(state);
    measure = { walls: [], height: null, openings: [] };
    let widest = 0;
    for (const f of frames) {
      const m = rotY(f.angle, f.x, f.z);
      const ops: WallOpening[] = [];
      for (const o of room.openings) {
        const range = o.wall === f.index ? openingRange(o, f) : null;
        if (!range) continue;
        const u0 = Math.min(toU(f, range[0]), toU(f, range[1]));
        const u1 = Math.max(toU(f, range[0]), toU(f, range[1]));
        const sill = o.kind === "door" ? 0 : Math.min(o.sill ?? WINDOW_DEFAULT.sill, H - 20);
        const top = o.kind === "door" ? Math.min(DOOR_HEIGHT, H - 5) : Math.min(sill + (o.height ?? WINDOW_DEFAULT.height), H - 3);
        if (top - sill < 5) continue;
        ops.push({ u0, u1, sill, top, door: o.kind === "door" });
        // In the middle of the opening (above it would run into the view's buttons).
        const label = toWorld(m, (u0 + u1) / 2, (sill + top) / 2, 6, f.angle);
        measure.openings.push({ kind: o.kind, at: [label.x, label.y, label.z], cm: Math.round(range[1] - range[0]) });
        if (o.kind === "window" && u1 - u0 > widest) {
          widest = u1 - u0;
          const out = toWorld(m, (u0 + u1) / 2, 330, -380, f.angle);
          windowLight = [out.x, out.y, out.z];
        }
      }
      b.wall(m, f.length, H, ops);
      // On the floor just in front of the cabinets: in view, and clear of the buttons at the top.
      const v = D + 16;
      const a = toWorld(m, 0, 1.5, v, f.angle);
      const c = toWorld(m, f.length, 1.5, v, f.angle);
      // Label past the middle, away from the shared corner, so two walls' labels never meet there.
      // Parallel: one label near the open end, the other further down the aisle.
      const labelU = fromCorner(state.layout)
        ? toU(f, f.length * 0.66)
        : state.layout === "P"
          ? f.length * (f.index === 0 ? 0.8 : 0.62)
          : f.length / 2;
      const mid = toWorld(m, labelU, 1.5, v + 8, f.angle);
      measure.walls.push({ wall: f.index, a: [a.x, a.y, a.z], b: [c.x, c.y, c.z], at: [mid.x, mid.y, mid.z], cm: Math.round(f.length) });
    }
    // Ceiling height, at the free end of wall A (or its middle in a U kitchen).
    const hx = state.layout === "U" ? A / 2 : A + 4;
    measure.height = { a: [hx, 0, 4], b: [hx, H, 4], at: [hx, H / 2, 10], cm: Math.round(H) };
    roomMinX = 0;
    roomMaxX = state.layout === "P" ? Math.max(A, B) : A;
    if (state.layout === "U") anchors.floorPlant = { x: 42, y: 0, z: B + 42, rotY: 0.4 };
    else anchors.floorPlant = { x: roomMaxX + 48, y: 0, z: 42, rotY: 0.4 };
  } else if (state.layout === "I") {
    roomMinX = -110;
    roomMaxX = A + 150;
    // Side wall at the start of the run, window in it.
    b.wall(rotY(0, roomMinX, 0), roomMaxX - roomMinX, H);
    windowAt = Math.min(roomDepth - 80, 200);
    b.wall(rotY(Math.PI / 2, roomMinX, roomDepth), roomDepth, H, [classicWindow(roomDepth - windowAt)]);
    anchors.floorPlant = { x: roomMinX + 50, y: 0, z: 42, rotY: 0.4 };
  } else {
    roomMinX = 0;
    roomMaxX = state.layout === "U" ? A : A + 150;
    b.wall(rotY(0, 0, 0), roomMaxX, H);
    windowAt = B + 110;
    b.wall(rotY(Math.PI / 2, 0, roomDepth), roomDepth, H, [classicWindow(roomDepth - windowAt)]);
    if (state.layout === "U") {
      const rightDepth = Math.max(C + 120, maxZ + 110);
      b.wall(rotY(-Math.PI / 2, A, 0), rightDepth, H);
      anchors.floorPlant = { x: 42, y: 0, z: B + 42, rotY: 0.4 };
    } else {
      anchors.floorPlant = { x: A + 48, y: 0, z: 42, rotY: 0.4 };
    }
  }
  if (!state.plants) anchors.floorPlant = null;
  b.ceiling(roomMinX, roomMaxX, state.room ? Math.max(maxZ, state.layout === "I" ? 300 : 0) : roomDepth, H);
  const windowX = state.layout === "I" ? roomMinX : 0;

  if (anchors.floorPlant) {
    minX = Math.min(minX, anchors.floorPlant.x - 30);
    maxX = Math.max(maxX, anchors.floorPlant.x + 30);
  }

  return {
    geometries: b.merge(),
    picks,
    openParts,
    bounds: { min: [minX, 0, 0], max: [maxX, dims.tallHeight, maxZ] },
    room: { minX: roomMinX, maxX: roomMaxX, maxZ: roomDepth },
    windowLight: windowLight ?? (state.room ? [-380, 330, 260] : [windowX - 380, 330, windowAt + 120]),
    anchors,
    islandFits: islandSlot(state, dims) !== null,
    fridgePlaced: !!fridge,
    fridgeNeededWall: fit.neededWall,
    cabinetTop: Math.max(dims.tallHeight, dims.wallBottom + dims.wallHeight + PANEL_T),
    measure,
  };
}

/* ------------------------------------------------------------------ */
/* Runs                                                                 */
/* ------------------------------------------------------------------ */

/** The window of the classic room (fixed size). */
const classicWindow = (center: number): WallOpening => ({
  u0: center - WINDOW.width / 2,
  u1: center + WINDOW.width / 2,
  sill: WINDOW.sill,
  top: WINDOW.top,
});

/** [s, e] minus the cut ranges. */
function pieces(s: number, e: number, cuts: [number, number][]): [number, number][] {
  let out: [number, number][] = [[s, e]];
  for (const [c0, c1] of cuts) {
    const next: [number, number][] = [];
    for (const [a, b] of out) {
      if (c1 <= a || c0 >= b) {
        next.push([a, b]);
        continue;
      }
      if (c0 > a) next.push([a, c0]);
      if (c1 < b) next.push([c1, b]);
    }
    out = next;
  }
  return out.filter(([a, b]) => b - a > 0.5);
}

interface RunOut {
  free: FreeCell[];
  wallSpots: { run: RunSpec; u: number }[];
  ledRanges: { run: RunSpec; u0: number; u1: number }[];
  picks: PickBox[];
  openParts: OpenPart[];
  /** Selection key of the cabinet shown open. */
  open: string | null;
}

/** Tap target for the cabinet [u0, u1] x [y0, y1] x [v0, v1] in a run frame. */
function pushPick(
  picks: PickBox[],
  m: Matrix4,
  angle: number,
  sel: Selection,
  u0: number,
  u1: number,
  y0: number,
  y1: number,
  v0: number,
  v1: number,
  accessory?: AccessoryId | null,
) {
  const c = toWorld(m, (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, angle);
  picks.push({ key: selectionKey(sel), center: [c.x, c.y, c.z], size: [u1 - u0, y1 - y0, v1 - v0], rotY: angle, accessory });
}

/** Drawer heights from the top, as fractions, by cabinet kind. */
const DRAWERS: Partial<Record<Unit["kind"], number[]>> = {
  drawer2: [0.42, 0.58],
  drawer3: [0.26, 0.34, 0.4],
  drawer4: [0.2, 0.24, 0.26, 0.3],
};


function buildRun(
  b: Builder,
  run: RunSpec,
  dims: Dimensions,
  units: { base: PlacedUnit[]; wall: PlacedUnit[]; extras?: { tall?: Unit; cornerStart?: Unit; cornerEnd?: Unit } },
  out: RunOut,
) {
  const D = dims.baseDepth;
  const WD = dims.wallDepth;
  const [s, e] = run.base;
  const m = run.m;
  const fridgeCut: [number, number][] = run.fridge ? [run.fridge.slot] : [];
  const fridgeAtStart = !!run.fridge && run.fridge.slot[0] <= s + 0.5;
  const fridgeAtEnd = !!run.fridge && run.fridge.slot[1] >= e - 0.5;
  const tallAtStart = !!run.tall && run.tall[0] <= s + 0.5;
  const tallAtEnd = !!run.tall && run.tall[1] >= e - 0.5;
  // Measured rooms: stretches kept free (doors, fridge, tall unit; windows for the wall cabinets).
  const blocks = run.blocks ?? [];
  const ranges = (zone: "base" | "wall" | "splash") => blocks.filter((k) => k[zone]).map((k): [number, number] => [k.u0, k.u1]);
  const baseCuts = ranges("base");
  /** Blocks whose sides are left open (a door, a corner kept free, a window): they get end panels. */
  const openSides = (zone: "base" | "wall", lo: number, hi: number) =>
    blocks
      .filter((k) => k[zone] && (k.kind === "door" || k.kind === "corner" || k.kind === "window"))
      .flatMap((k) => [...(k.u0 > lo + 0.5 && k.u0 < hi ? [{ u: k.u0, dir: 1 }] : []), ...(k.u1 < hi - 0.5 && k.u1 > lo ? [{ u: k.u1, dir: -1 }] : [])])
      // Not where another block or a cut continues.
      .filter(({ u, dir }) => !blocks.some((o) => o[zone] && (dir > 0 ? o.u1 >= u - 0.5 && o.u0 < u - 0.5 : o.u0 <= u + 0.5 && o.u1 > u + 0.5)));
  const startBlocked = blocks.some((k) => k.base && k.u0 <= s + 0.5);
  const endBlocked = blocks.some((k) => k.base && k.u1 >= e - 0.5);
  const sel = (zone: Selection["zone"], id?: string): Selection => ({ run: run.key, zone, id });

  const gola = b.handle === "gola";
  const baseTop = dims.baseHeight;
  const doorTop = gola ? baseTop - 7 : baseTop - 0.5;
  const doorBottom = dims.plinth + 0.5;
  b.zone = "lower";

  // Carcass (hollow where a cabinet is open-fronted), plinth and gola channel, around the fridge.
  // Base / wall cabinets are keyed by id; the tall unit and corners by their zone only.
  const isOpen = (zone: Selection["zone"], u: Unit) =>
    out.open === selectionKey(sel(zone, zone === "base" || zone === "wall" ? u.id : undefined)) && canOpen({ zone }, u);
  const openCuts = units.base.filter((p) => p.unit.kind === "open" || isOpen("base", p.unit)).map((p): [number, number] => [p.u0, p.u1]);
  // A freestanding cooker stands in a gap: no carcass, plinth or worktop there.
  const cookerCuts = units.base.filter((p) => isCooker(p.unit)).map((p): [number, number] => [p.u0, p.u1]);
  for (const [a, c] of pieces(s, e, [...fridgeCut, ...openCuts, ...cookerCuts, ...baseCuts])) {
    b.box(m, "carcass", a, c, dims.plinth, baseTop, 0, D - FRONT_T);
    if (gola) b.box(m, "gola", a, c, doorTop + 0.3, baseTop - 0.3, D - FRONT_T, D - FRONT_T + 0.6);
  }
  for (const [a, c] of pieces(s, e, [...fridgeCut, ...cookerCuts, ...baseCuts])) b.box(m, "carcass", a, c, 0, dims.plinth, 0, D - 5);

  // Blind corners: no front of their own, but they can be tapped (corner fittings).
  for (const [zone, a, c] of [["cornerStart", s, s + D], ["cornerEnd", e - D, e]] as const) {
    if (!(zone === "cornerStart" ? run.cornerStart : run.cornerEnd)) continue;
    const corner = units.extras?.[zone];
    pushPick(out.picks, m, run.angle, sel(zone), a, c, 0, baseTop, 0, D, corner?.accessory);
    if (corner && isOpen(zone, corner)) buildOpenCorner(b, m, run.angle, a, c, dims, zone === "cornerEnd", out.openParts);
  }

  const list = units.base;
  const near = (i: number) => {
    const n = [list[i - 1]?.unit, list[i + 1]?.unit];
    if (n.some((u) => u?.kind === "sink")) return "sink" as const;
    if (n.some((u) => u?.hob)) return "hob" as const;
    return null;
  };
  list.forEach((p, i) => {
    const side: Side = p.index % 2 === 0 ? "end" : "start";
    if (isOpen("base", p.unit)) buildOpenBase(b, m, run.angle, p, dims, doorBottom, doorTop, D, side, out.openParts);
    else buildBaseUnit(b, m, p, dims, doorBottom, doorTop, D, side);
    if (p.index >= 0 && (p.unit.kind !== "filler" || p.u1 - p.u0 >= MIN_FREE_PICK)) {
      pushPick(out.picks, m, run.angle, sel("base", p.unit.id), p.u0, p.u1, 0, baseTop, 0, D, p.unit.accessory);
    }
    const k = p.unit.kind;
    if ((k === "door" || k === "door2" || k.startsWith("drawer")) && !p.unit.hob && p.u1 - p.u0 >= 30) {
      out.free.push({ run, u0: p.u0, u1: p.u1, next: near(i) });
    }
  });

  // Worktop and backsplash, around the fridge.
  const top = dims.baseHeight + dims.worktop;
  let [w0, w1] = run.worktop;
  if (run.exposedStart && !fridgeAtStart && !tallAtStart && !startBlocked) w0 -= PANEL_T + 1;
  if (run.exposedEnd && !tallAtEnd && !fridgeAtEnd && !endBlocked) w1 += PANEL_T + 1;
  // Beside a door the worktop runs over the end panel.
  const baseSides = openSides("base", s, e);
  const topCuts = blocks
    .filter((k) => k.base)
    .map((k): [number, number] => {
      const open = k.kind === "door" || k.kind === "corner";
      const lo = open && baseSides.some((p) => p.dir > 0 && Math.abs(p.u - k.u0) < 0.5) ? k.u0 + PANEL_T + 1 : k.u0;
      const hi = open && baseSides.some((p) => p.dir < 0 && Math.abs(p.u - k.u1) < 0.5) ? k.u1 - PANEL_T - 1 : k.u1;
      return [lo, hi];
    });
  for (const [a, c] of pieces(w0, w1, [...fridgeCut, ...cookerCuts, ...topCuts])) b.box(m, "worktop", a, c, baseTop, top, 0, D + 2);
  for (const [a, c] of pieces(run.splash[0], run.splash[1], [...fridgeCut, ...ranges("splash")])) b.box(m, "splash", a, c, top, dims.wallBottom, 0, 1);

  // End panels on exposed ends, and beside doors.
  if (run.exposedStart && !fridgeAtStart && !tallAtStart && !startBlocked) b.box(m, "front", s - PANEL_T, s, 0, baseTop, 0, D);
  if (run.exposedEnd && !tallAtEnd && !fridgeAtEnd && !endBlocked) b.box(m, "front", e, e + PANEL_T, 0, baseTop, 0, D);
  for (const p of baseSides) {
    if (p.dir > 0) b.box(m, "front", p.u, p.u + PANEL_T, 0, baseTop, 0, D);
    else b.box(m, "front", p.u - PANEL_T, p.u, 0, baseTop, 0, D);
  }

  // Wall cabinets.
  b.zone = "upper";
  const [ws, we] = run.wall;
  const wb = dims.wallBottom;
  const wt = dims.wallBottom + dims.wallHeight;
  const wallCuts = ranges("wall");
  const wallFree = (a: number, c: number) => !wallCuts.some(([k0, k1]) => a < k1 && c > k0);
  if (run.cornerStart && wallFree(ws, ws + WD)) b.box(m, "carcass", ws, ws + WD, wb, wt, 0, WD - FRONT_T);
  if (run.cornerEnd && wallFree(we - WD, we)) b.box(m, "carcass", we - WD, we, wb, wt, 0, WD - FRONT_T);

  let led: [number, number] | null = null;
  const flushLed = () => {
    if (led) out.ledRanges.push({ run, u0: led[0], u1: led[1] });
    led = null;
  };
  for (const p of units.wall) {
    const side: Side = p.index % 2 === 0 ? "end" : "start";
    const isHood = p.unit.kind === "appliance";
    // A window or door between two cabinets breaks the LED strip.
    if (led && p.u0 > led[1] + 0.5) flushLed();
    if (isHood) flushLed();
    else led = led ? [led[0], p.u1] : [p.u0, p.u1];
    if (isOpen("wall", p.unit)) buildOpenWall(b, m, run.angle, p, dims, WD, side, out.openParts);
    else buildWallUnit(b, m, p, dims, WD, side);
    if (p.index >= 0 && (p.unit.kind !== "filler" || p.u1 - p.u0 >= MIN_FREE_PICK)) {
      pushPick(out.picks, m, run.angle, sel("wall", p.unit.id), p.u0, p.u1, wb, wt, 0, WD, p.unit.accessory);
    }
    if ((p.unit.kind === "door" || p.unit.kind === "door2") && p.u1 - p.u0 >= 45) out.wallSpots.push({ run, u: (p.u0 + p.u1) / 2 });
  }
  flushLed();
  const wallFridgeStart = !!run.fridge && run.fridge.slot[0] <= ws + 0.5;
  const wallFridgeEnd = !!run.fridge && run.fridge.slot[1] >= we - 0.5;
  const wallStartBlocked = tallAtStart || blocks.some((k) => k.wall && k.u0 <= ws + 0.5);
  const wallEndBlocked = tallAtEnd || blocks.some((k) => k.wall && k.u1 >= we - 0.5);
  const panelStart = run.exposedStart && !wallFridgeStart && !wallStartBlocked;
  const panelEnd = run.exposedEnd && !wallFridgeEnd && !wallEndBlocked;
  if (panelStart) b.box(m, "front", ws - PANEL_T, ws, wb, wt, 0, WD);
  if (panelEnd) b.box(m, "front", we, we + PANEL_T, wb, wt, 0, WD);
  for (const p of openSides("wall", ws, we)) {
    if (p.dir > 0) b.box(m, "front", p.u, p.u + PANEL_T, wb, wt + PANEL_T, 0, WD);
    else b.box(m, "front", p.u - PANEL_T, p.u, wb, wt + PANEL_T, 0, WD);
  }
  // Finished top panel over the wall units.
  const capStart = panelStart ? ws - PANEL_T : ws;
  const capEnd = panelEnd ? we + PANEL_T : we;
  for (const [a, c] of pieces(capStart, capEnd, [...fridgeCut, ...wallCuts])) b.box(m, "front", a, c, wt, wt + PANEL_T, 0, WD);

  if (run.tall) {
    b.zone = "lower";
    const side: Side = run.exposedEnd ? "start" : "end";
    const tall = units.extras?.tall;
    if (tall?.kind === "ovenTower") buildOvenTower(b, m, run.tall, dims, side);
    else if (tall?.kind === "glass") buildGlassTall(b, m, run.tall, dims, side, tall.glass ?? DEFAULT_TALL_GLASS);
    else if (isOpen("tall", tall ?? { id: "tall", w: 60, kind: "pantry" })) buildOpenTall(b, m, run.angle, run.tall, dims, side, tall?.accessory, out.openParts);
    else buildTall(b, m, run.tall, dims, side, dims.wallBottom);
    pushPick(out.picks, m, run.angle, sel("tall"), run.tall[0], run.tall[1], 0, dims.tallHeight, 0, D, tall?.accessory);
  }
  if (run.fridge) {
    const handleSide: Side = fridgeAtEnd ? "start" : "end";
    if (run.fridge.kind === "integrated") {
      b.zone = "lower";
      buildTall(b, m, run.fridge.slot, dims, handleSide, 128);
    } else {
      buildSteelFridge(b, m, run.fridge.slot, dims);
    }
    const h = run.fridge.kind === "integrated" ? dims.tallHeight : wt + PANEL_T;
    pushPick(out.picks, m, run.angle, sel("fridge"), run.fridge.slot[0], run.fridge.slot[1], 0, h, 0, D + 2);
  }
}

/** One base cabinet (also used for the island). */
function buildBaseUnit(b: Builder, m: Matrix4, p: PlacedUnit, dims: Dimensions, doorBottom: number, doorTop: number, D: number, side: Side) {
  const { unit, u0, u1 } = p;
  const baseTop = dims.baseHeight;
  switch (unit.kind) {
    case "filler":
      b.box(m, "front", u0 + GAP, u1 - GAP, doorBottom, doorTop, D - FRONT_T, D);
      break;
    case "open":
      b.hollow(m, u0, u1, dims.plinth, baseTop, D - 0.5, [(dims.plinth + baseTop) / 2], b.shelfKey);
      break;
    case "sink":
      buildSink(b, m, u0, u1, dims, unit.sink ?? DEFAULT_SINK);
      b.doors(m, u0, u1, doorBottom, doorTop, D, side, "base", u1 - u0 >= 80 ? 2 : 1);
      break;
    case "appliance":
      if (unit.appliance === "cooker") buildCooker(b, m, u0, u1, dims, D);
      else if (unit.appliance === "dishwasher") buildDishwasher(b, m, u0, u1, doorBottom, doorTop, D);
      else if (unit.appliance === "microwave") buildMicrowave(b, m, u0, u1, doorBottom, doorTop, D);
      else buildOven(b, m, u0, u1, dims, doorBottom, doorTop);
      break;
    case "drawer2":
    case "drawer3":
    case "drawer4":
      b.drawers(m, u0, u1, doorBottom, doorTop, D, DRAWERS[unit.kind]!);
      break;
    case "door2":
      b.doors(m, u0, u1, doorBottom, doorTop, D, side, "base", 2);
      break;
    default:
      b.doors(m, u0, u1, doorBottom, doorTop, D, side, "base", 1);
  }
  if (unit.hob && unit.kind !== "sink" && !isCooker(unit)) buildHob(b, m, u0, u1, dims, unit.hob, D);
}

/** One wall cabinet. */
function buildWallUnit(b: Builder, m: Matrix4, p: PlacedUnit, dims: Dimensions, WD: number, side: Side) {
  const { unit, u0, u1 } = p;
  const wb = dims.wallBottom;
  const wt = dims.wallBottom + dims.wallHeight;
  const y0 = b.handle === "gola" ? wb - 2.5 : wb + 0.2;
  if (unit.kind === "open") {
    b.hollow(m, u0, u1, wb, wt, WD - 0.5, [wb + dims.wallHeight / 2], b.shelfKey);
    return;
  }
  if (unit.kind === "appliance" && (unit.hood === "chimney60" || unit.hood === "chimney90")) {
    // Chimney hood: steel canopy and a stack up to the ceiling.
    buildChimneyHood(b, m, (u0 + u1) / 2, Math.min(u1 - u0, unit.hood === "chimney90" ? 90 : 60) - 1, wb + 2, dims.ceiling, 50);
    return;
  }
  if (unit.kind === "appliance") {
    // Hood hidden under a lift-up cabinet.
    const hoodTop = wb + 30;
    b.box(m, "carcass", u0, u1, hoodTop, wt, 0, WD - FRONT_T);
    b.flap(m, u0, u1, hoodTop, wt, WD);
    b.box(m, "steel", u0 + 1, u1 - 1, wb + 15, hoodTop, 0, 48);
    b.box(m, "glass", u0 + 3, u1 - 3, wb + 16, wb + 18, 48, 48.4);
    b.box(m, "splash", u0, u1, wb, wb + 15, 0, 1);
    return;
  }
  if (unit.kind === "glass") {
    // Hollow cabinet with two shelves, seen through framed glass doors.
    const h = wt - wb;
    b.hollow(m, u0, u1, wb, wt, WD - FRONT_T, [wb + h / 3, wb + (2 * h) / 3]);
    const glass = unit.glass ?? { type: "clear", frame: "black", led: false };
    if (glass.led) {
      b.box(m, "cabLed", u0 + 3, u1 - 3, wt - PANEL_T - 0.6, wt - PANEL_T - 0.1, WD - 9, WD - 6);
      b.plane(m, "cabGlow", u0 + PANEL_T, u1 - PANEL_T, wb + PANEL_T, wt - PANEL_T, 1.2, "vertical");
    }
    const leaves = u1 - u0 >= 80 ? 2 : 1;
    const step = (u1 - u0) / leaves;
    for (let k = 0; k < leaves; k++) {
      const a = u0 + k * step + GAP;
      const c = u0 + (k + 1) * step - GAP;
      b.glassDoor(m, a, c, y0, wt - 0.2, WD, FRAME_KEYS[glass.frame], GLASS_KEYS[glass.type]);
      const leafSide: Side = leaves === 2 ? (k === 0 ? "end" : "start") : side;
      if (b.handle !== "gola") b.handleAt(m, leafSide === "end" ? c - 4 : a + 4, y0 + 6 + 8, WD, "y", 16);
    }
    return;
  }
  b.box(m, "carcass", u0, u1, wb, wt, 0, WD - FRONT_T);
  if (unit.kind === "filler") {
    b.box(m, "front", u0 + GAP, u1 - GAP, y0, wt - 0.2, WD - FRONT_T, WD);
    return;
  }
  if (unit.kind === "lift") {
    b.flap(m, u0, u1, wb, wt, WD);
    return;
  }
  b.doors(m, u0, u1, y0, wt - 0.2, WD, side, "wall", unit.kind === "door2" ? 2 : 1);
}

/** Tall unit: pantry, or an integrated fridge with fronts matching the cabinets. */
function buildTall(b: Builder, m: Matrix4, [t0, t1]: [number, number], dims: Dimensions, side: Side, split: number) {
  const D = dims.baseDepth;
  const H = dims.tallHeight;
  b.box(m, "carcass", t0, t1, 0, dims.plinth, 0, D - 5);
  b.box(m, "carcass", t0 + PANEL_T, t1 - PANEL_T, dims.plinth, H - PANEL_T, 0, D - FRONT_T);
  b.box(m, "front", t0, t0 + PANEL_T, 0, H, 0, D);
  b.box(m, "front", t1 - PANEL_T, t1, 0, H, 0, D);
  b.box(m, "front", t0 + PANEL_T, t1 - PANEL_T, H - PANEL_T, H, 0, D - FRONT_T);
  const u0 = t0 + PANEL_T;
  const u1 = t1 - PANEL_T;
  b.front(m, u0 + GAP, u1 - GAP, dims.plinth + 0.5, split - 0.2, D);
  b.front(m, u0 + GAP, u1 - GAP, split + 0.2, H - PANEL_T - 0.2, D);
  if (b.handle !== "gola") {
    const hu = side === "end" ? u1 - 4 : u0 + 4;
    b.handleAt(m, hu, split - 0.2 - 6 - 15, D, "y", 30);
    b.handleAt(m, hu, split + 0.2 + 6 + 10, D, "y", 20);
  }
}

/** Tall cabinet with a built-in oven 60 and a microwave above it, doors below and on top. */
function buildOvenTower(b: Builder, m: Matrix4, [t0, t1]: [number, number], dims: Dimensions, side: Side) {
  const D = dims.baseDepth;
  const H = dims.tallHeight;
  b.zone = "lower";
  b.box(m, "carcass", t0, t1, 0, dims.plinth, 0, D - 5);
  b.box(m, "carcass", t0 + PANEL_T, t1 - PANEL_T, dims.plinth, H - PANEL_T, 0, D - FRONT_T);
  b.box(m, "front", t0, t0 + PANEL_T, 0, H, 0, D);
  b.box(m, "front", t1 - PANEL_T, t1, 0, H, 0, D);
  b.box(m, "front", t0 + PANEL_T, t1 - PANEL_T, H - PANEL_T, H, 0, D - FRONT_T);
  const u0 = t0 + PANEL_T;
  const u1 = t1 - PANEL_T;
  const ovenBottom = 80;
  const ovenTop = 140;
  const mwTop = 179;
  b.front(m, u0 + GAP, u1 - GAP, dims.plinth + 0.5, ovenBottom - 0.4, D);
  // Oven
  b.box(m, "steel", u0 + GAP, u1 - GAP, ovenBottom, ovenTop, D - FRONT_T, D - 0.2);
  b.box(m, "glass", u0 + 2.5, u1 - 2.5, ovenBottom + 2, ovenTop - 13, D - 0.2, D + 0.6);
  b.box(m, "glass", u0 + 2.5, u1 - 2.5, ovenTop - 8, ovenTop - 2.5, D - 0.2, D + 0.3);
  b.cyl(m, "steel", "u", [(u0 + u1) / 2, ovenTop - 10.5, D + 2.6], 0.7, u1 - u0 - 14);
  // Microwave
  b.box(m, "steel", u0 + GAP, u1 - GAP, ovenTop + 0.4, mwTop, D - FRONT_T, D - 0.2);
  b.box(m, "glass", u0 + 2.5, u1 - 13, ovenTop + 3, mwTop - 3, D - 0.2, D + 0.5);
  b.box(m, "glass", u1 - 11, u1 - 3, ovenTop + 3, mwTop - 3, D - 0.2, D + 0.3);
  b.front(m, u0 + GAP, u1 - GAP, mwTop + 0.4, H - PANEL_T - 0.2, D);
  if (b.handle !== "gola") {
    const hu = side === "end" ? u1 - 4 : u0 + 4;
    b.handleAt(m, hu, ovenBottom - 12, D, "y", 20);
    b.handleAt(m, hu, mwTop + 10, D, "y", 16);
  }
}

/** Tall display cabinet: shelves behind two framed glass doors (lower and upper), optional light inside. */
function buildGlassTall(b: Builder, m: Matrix4, [t0, t1]: [number, number], dims: Dimensions, side: Side, glass: GlassSpec) {
  const D = dims.baseDepth;
  const H = dims.tallHeight;
  b.zone = "lower";
  b.box(m, "carcass", t0, t1, 0, dims.plinth, 0, D - 5);
  b.box(m, "front", t0, t0 + PANEL_T, 0, H, 0, D);
  b.box(m, "front", t1 - PANEL_T, t1, 0, H, 0, D);
  b.box(m, "front", t0 + PANEL_T, t1 - PANEL_T, H - PANEL_T, H, 0, D - FRONT_T);
  const u0 = t0 + PANEL_T;
  const u1 = t1 - PANEL_T;
  const split = 90;
  const inner = [dims.plinth + 40, split, 125, 160, 190];
  b.hollow(m, u0, u1, dims.plinth, H - PANEL_T, D - FRONT_T, inner);
  if (glass.led) {
    b.box(m, "cabLed", u0 + 3, u1 - 3, H - 2 * PANEL_T - 0.6, H - 2 * PANEL_T - 0.1, D - 12, D - 9);
    b.plane(m, "cabGlow", u0 + PANEL_T, u1 - PANEL_T, split + 2, H - 2 * PANEL_T, 1.2, "vertical");
  }
  const frame = FRAME_KEYS[glass.frame];
  const pane = GLASS_KEYS[glass.type];
  b.glassDoor(m, u0 + GAP, u1 - GAP, dims.plinth + 0.5, split - 0.2, D, frame, pane);
  b.glassDoor(m, u0 + GAP, u1 - GAP, split + 0.2, H - PANEL_T - 0.2, D, frame, pane);
  if (b.handle !== "gola") {
    const hu = side === "end" ? u1 - 4 : u0 + 4;
    b.handleAt(m, hu, split - 0.2 - 6 - 10, D, "y", 20);
    b.handleAt(m, hu, split + 0.2 + 6 + 10, D, "y", 20);
  }
}

/** Side-by-side stainless fridge (90 x 180) in a housing with a bridge unit above. */
function buildSteelFridge(b: Builder, m: Matrix4, [a, c]: [number, number], dims: Dimensions) {
  const D = dims.baseDepth;
  const wt = dims.wallBottom + dims.wallHeight;
  b.zone = "lower";
  b.box(m, "front", a, a + PANEL_T, 0, wt + PANEL_T, 0, D + 2);
  b.box(m, "front", c - PANEL_T, c, 0, wt + PANEL_T, 0, D + 2);
  b.zone = "upper";
  const bridge0 = 186;
  b.box(m, "carcass", a + PANEL_T, c - PANEL_T, bridge0, wt, 0, D - FRONT_T);
  b.flap(m, a + PANEL_T, c - PANEL_T, bridge0, wt, D);
  b.box(m, "front", a + PANEL_T, c - PANEL_T, wt, wt + PANEL_T, 0, D + 2);

  const f0 = a + PANEL_T + 0.6;
  const f1 = c - PANEL_T - 0.6;
  const mid = (f0 + f1) / 2;
  b.box(m, "glass", f0 + 1, f1 - 1, 0, 2, 2, D - 2);
  b.box(m, "steel", f0, f1, 2, 180, 1, D - 0.5);
  b.box(m, "steel", f0, mid - 0.25, 2.3, 179.6, D - 0.5, D + 3.5);
  b.box(m, "steel", mid + 0.25, f1, 2.3, 179.6, D - 0.5, D + 3.5);
  // Water / ice dispenser on the freezer door.
  b.box(m, "glass", f0 + 10, f0 + 27, 104, 134, D + 3.5, D + 3.9);
  // Long vertical handles either side of the split.
  for (const hu of [mid - 4, mid + 4]) {
    b.cyl(m, "steel", "y", [hu, 112, D + 7.2], 1, 100, 12);
    for (const dy of [-46, 46]) b.cyl(m, "steel", "v", [hu, 112 + dy, D + 5.3], 0.7, 3.8, 8);
  }
}

/** Built-in oven under the worktop: a shallow drawer, then the oven. */
function buildOven(b: Builder, m: Matrix4, u0: number, u1: number, dims: Dimensions, doorBottom: number, doorTop: number) {
  const D = dims.baseDepth;
  const ovenBottom = doorBottom + 17.5;
  b.drawers(m, u0, u1, doorBottom, ovenBottom - 0.4, D, [1]);
  // Brushed steel frame, black glass door, control strip, bar handle.
  b.box(m, "steel", u0 + GAP, u1 - GAP, ovenBottom, doorTop, D - FRONT_T, D - 0.2);
  b.box(m, "glass", u0 + 2.5, u1 - 2.5, ovenBottom + 2, doorTop - 13, D - 0.2, D + 0.6);
  b.box(m, "glass", u0 + 2.5, u1 - 2.5, doorTop - 8, doorTop - 2.5, D - 0.2, D + 0.3);
  const cu = (u0 + u1) / 2;
  b.cyl(m, "steel", "u", [cu, doorTop - 10.5, D + 2.6], 0.7, u1 - u0 - 14);
  for (const du of [-(u1 - u0 - 16) / 2, (u1 - u0 - 16) / 2]) b.cyl(m, "steel", "v", [cu + du, doorTop - 10.5, D + 1.2], 0.45, 2.8);
}

const isCooker = (u: Unit) => u.kind === "appliance" && u.appliance === "cooker";

/** Hob on the worktop: gas (burners) or induction (zones), 60 or 90 cm, centred on the cabinet. */
function buildHob(b: Builder, m: Matrix4, u0: number, u1: number, dims: Dimensions, hob: HobId, D: number) {
  const top = dims.baseHeight + dims.worktop;
  const cu = (u0 + u1) / 2;
  const wide = hob === "gas90" || hob === "induction90";
  const w = Math.min(wide ? 88 : 58, u1 - u0 - 2);
  b.box(m, "glass", cu - w / 2, cu + w / 2, top, top + 0.6, 6, D - 4);
  // Burner / zone centres: four in a square, or five with a large one in the middle.
  const spots: [number, number, number][] = wide
    ? [[-30, 18, 4.5], [-30, 42, 5.5], [0, 30, 7.5], [30, 18, 5.5], [30, 42, 4.5]]
    : [[-12, 18, 5.5], [-12, 42, 4.5], [12, 18, 4.5], [12, 42, 5.5]];
  const gas = hob === "gas60" || hob === "gas90";
  for (const [du, v, r] of spots) {
    if (gas) {
      b.cyl(m, "gola", "y", [cu + du, top + 0.8, v], r + 1, 0.4, 20);
      b.cyl(m, "steel", "y", [cu + du, top + 1.2, v], r * 0.55, 0.8, 16);
    } else {
      // Induction: a thin grey ring printed on the glass.
      b.cyl(m, "gola", "y", [cu + du, top + 0.62, v], r + 3, 0.04, 28);
      b.cyl(m, "glass", "y", [cu + du, top + 0.66, v], r + 2.4, 0.04, 28);
    }
  }
  if (!gas) b.box(m, "gola", cu - 8, cu + 8, top + 0.6, top + 0.64, D - 9, D - 7);
}

/** Freestanding cooker, 90 cm: steel body, oven door, knobs and a five-burner top. */
function buildCooker(b: Builder, m: Matrix4, u0: number, u1: number, dims: Dimensions, D: number) {
  const top = dims.baseHeight + dims.worktop;
  const a = u0 + 0.3;
  const c = u1 - 0.3;
  const cu = (u0 + u1) / 2;
  b.box(m, "steel", a, c, 1.5, top - 1, 2, D - 1);
  b.box(m, "gola", a, c, 0, 1.5, 6, D - 6);
  // Oven door (black glass), handle and the knob strip.
  b.box(m, "glass", a + 3, c - 3, 14, top - 18, D - 1, D);
  b.cyl(m, "steel", "u", [cu, top - 21, D + 2.5], 0.8, c - a - 16);
  for (const du of [-(c - a - 18) / 2, (c - a - 18) / 2]) b.cyl(m, "steel", "v", [cu + du, top - 21, D + 1], 0.5, 3);
  for (let k = 0; k < 6; k++) b.cyl(m, "gola", "v", [a + 9 + (k * (c - a - 18)) / 5, top - 8, D + 0.8], 1.9, 2.2, 14);
  // Top: black enamel with five burners.
  b.box(m, "glass", a, c, top - 1, top + 0.4, 2, D - 1);
  for (const [du, v, r] of [[-28, 16, 4.5], [-28, 40, 5.5], [0, 28, 7.5], [28, 16, 5.5], [28, 40, 4.5]] as const) {
    b.cyl(m, "gola", "y", [cu + du, top + 0.6, v], r + 1, 0.4, 20);
    b.cyl(m, "steel", "y", [cu + du, top + 1, v], r * 0.55, 0.8, 16);
  }
}

/** Semi-integrated dishwasher: cabinet front with a steel control strip on top. */
function buildDishwasher(b: Builder, m: Matrix4, u0: number, u1: number, doorBottom: number, doorTop: number, D: number) {
  b.front(m, u0 + GAP, u1 - GAP, doorBottom, doorTop - 9, D);
  b.box(m, "steel", u0 + GAP, u1 - GAP, doorTop - 8.6, doorTop, D - FRONT_T, D);
  b.box(m, "glass", u0 + 6, u0 + 16, doorTop - 6, doorTop - 3, D, D + 0.2);
  if (b.handle !== "gola") b.handleAt(m, (u0 + u1) / 2, doorTop - 14, D, "u", Math.min(32, (u1 - u0) * 0.45));
}

/** Built-in microwave at the top of the cabinet, a drawer below. */
function buildMicrowave(b: Builder, m: Matrix4, u0: number, u1: number, doorBottom: number, doorTop: number, D: number) {
  const split = doorTop - 39;
  b.drawers(m, u0, u1, doorBottom, split - 0.4, D, [1]);
  b.box(m, "steel", u0 + GAP, u1 - GAP, split, doorTop, D - FRONT_T, D - 0.2);
  b.box(m, "glass", u0 + 2.5, u1 - 13, split + 3, doorTop - 3, D - 0.2, D + 0.5);
  b.box(m, "glass", u1 - 11, u1 - 3, split + 3, doorTop - 3, D - 0.2, D + 0.3);
}

/** Chimney hood: steel canopy at `y0`, then a stack to the ceiling. */
function buildChimneyHood(b: Builder, m: Matrix4, cu: number, w: number, y0: number, ceiling: number, depth: number) {
  b.box(m, "steel", cu - w / 2, cu + w / 2, y0, y0 + 6, 0, depth);
  b.box(m, "steel", cu - w / 2 + 4, cu + w / 2 - 4, y0 + 6, y0 + 16, 0, depth - 12);
  b.box(m, "glass", cu - w / 2 + 3, cu + w / 2 - 3, y0 - 0.2, y0, 4, depth - 4);
  b.box(m, "steel", cu - 13, cu + 13, y0 + 16, ceiling, 0, 25);
}

/**
 * Inset sink: one or two bowls, stainless steel or black granite, and a
 * tap in chrome, black or gold (centred between two bowls).
 */
function buildSink(b: Builder, m: Matrix4, u0: number, u1: number, dims: Dimensions, spec: SinkSpec) {
  const top = dims.baseHeight + dims.worktop;
  const cu = (u0 + u1) / 2;
  const granite = spec.material === "granite";
  const rim: MatKey = granite ? "granite" : "steel";
  const bowl: MatKey = granite ? "graniteBowl" : "basin";
  b.box(m, rim, u0 + 4, u1 - 4, top, top + (granite ? 0.8 : 0.3), 8, 53);
  const y = top + (granite ? 0.8 : 0.3);
  const bowls: [number, number][] =
    SINK_BOWLS[spec.size] === 2 ? [[u0 + 8, cu - 2], [cu + 2, u1 - 8]] : [[u0 + 8, u1 - 8]];
  for (const [a, c] of bowls) {
    b.box(m, bowl, a, c, y, y + 0.15, 12, 49);
    // Drain
    b.cyl(m, rim, "y", [(a + c) / 2, y + 0.2, 30], 1.8, 0.1, 16);
  }
  // Tap: column, spout and lever.
  const tap = TAP_KEYS[spec.tap];
  b.cyl(m, tap, "y", [cu, top + 16, 6], 1.4, 32, 16);
  b.cyl(m, tap, "v", [cu, top + 31, 6 + 9], 1.1, 18, 16);
  b.cyl(m, tap, "u", [cu + 3, top + 22, 6], 0.5, 6, 8);
}

function buildIsland(
  b: Builder,
  island: { x0: number; z0: number; length: number; depth: number },
  dims: Dimensions,
  seated: boolean,
  units: Unit[],
  out: { picks: PickBox[]; openParts: OpenPart[]; open: string | null },
  thick = false,
) {
  // A thick worktop sits on the same cabinets; sinks and hobs sit on its top.
  if (thick) dims = { ...dims, worktop: dims.worktop + THICK_TOP };
  const L = island.length;
  const Dp = island.depth;
  // With seating, the fronts face the kitchen and the overhang faces the room.
  const angle = seated ? Math.PI : 0;
  const m = seated ? rotY(Math.PI, island.x0 + L, island.z0 + Dp) : new Matrix4().setPosition(new Vector3(island.x0, 0, island.z0));
  const baseTop = dims.baseHeight;
  const gola = b.handle === "gola";
  const doorTop = gola ? baseTop - 7 : baseTop - 0.5;
  const doorBottom = dims.plinth + 0.5;
  b.zone = "island";

  const placed = place(units, [0, L]).filter((p) => p.unit.id !== END_ID);
  const isOpen = (u: Unit) => out.open === selectionKey({ run: "island", zone: "base", id: u.id }) && canOpen({ zone: "base" }, u);
  const openCuts = placed.filter((p) => p.unit.kind === "open" || isOpen(p.unit)).map((p): [number, number] => [p.u0, p.u1]);
  for (const [a, c] of pieces(0, L, openCuts)) {
    b.box(m, "carcass", a, c, dims.plinth, baseTop, PANEL_T, Dp - FRONT_T);
    if (gola) b.box(m, "gola", a, c, doorTop + 0.3, baseTop - 0.3, Dp - FRONT_T, Dp - FRONT_T + 0.6);
  }
  b.box(m, "carcass", 0, L, 0, dims.plinth, PANEL_T, Dp - 5);
  b.box(m, "front", 0, L, 0, baseTop, 0, PANEL_T);
  b.box(m, "front", -PANEL_T, 0, 0, baseTop, 0, Dp);
  b.box(m, "front", L, L + PANEL_T, 0, baseTop, 0, Dp);

  for (const p of placed) {
    const side: Side = p.index === 0 ? "end" : "start";
    if (isOpen(p.unit)) buildOpenBase(b, m, angle, p, dims, doorBottom, doorTop, Dp, side, out.openParts);
    else buildBaseUnit(b, m, p, dims, doorBottom, doorTop, Dp, side);
    pushPick(out.picks, m, angle, { run: "island", zone: "base", id: p.unit.id }, p.u0, p.u1, 0, baseTop, PANEL_T, Dp, p.unit.accessory);
  }
  const top = baseTop + dims.worktop;
  b.box(m, "worktop", -PANEL_T - 2, L + PANEL_T + 2, baseTop, top, seated ? -ISLAND_OVERHANG : -2, Dp + 2);
  // Island hood over a hob on the island: a ceiling-hung canopy.
  for (const p of placed) {
    if (!p.unit.hob || p.unit.hood !== "island") continue;
    const cu = (p.u0 + p.u1) / 2;
    const w = Math.min(90, Math.max(60, p.u1 - p.u0));
    b.box(m, "steel", cu - w / 2, cu + w / 2, top + 68, top + 74, Dp / 2 - 28, Dp / 2 + 28);
    b.box(m, "steel", cu - w / 2 + 6, cu + w / 2 - 6, top + 74, top + 86, Dp / 2 - 22, Dp / 2 + 22);
    b.box(m, "glass", cu - w / 2 + 4, cu + w / 2 - 4, top + 67.8, top + 68, Dp / 2 - 24, Dp / 2 + 24);
    b.box(m, "steel", cu - 13, cu + 13, top + 86, dims.ceiling, Dp / 2 - 13, Dp / 2 + 13);
  }
}

/* ------------------------------------------------------------------ */
/* Opened cabinet: moving fronts and simple contents                    */
/* ------------------------------------------------------------------ */

const DOOR_OPEN = (100 * Math.PI) / 180;

/** World directions of a run's u (along) and v (out of the wall) axes. */
function runAxes(angle: number) {
  return {
    u: [Math.cos(angle), 0, -Math.sin(angle)] as [number, number, number],
    v: [Math.sin(angle), 0, Math.cos(angle)] as [number, number, number],
  };
}

/** A second builder for the parts that move (same zone, door style and handles). */
function mover(b: Builder) {
  const mv = new Builder(b.dims, b.door, b.handle, b.shelves);
  mv.zone = b.zone;
  return mv;
}

function finishPart(mv: Builder, pivot: Placement, motion: OpenPart["motion"]): OpenPart {
  const geometries = mv.merge();
  for (const g of Object.values(geometries)) g?.translate(-pivot.x, -pivot.y, -pivot.z);
  return { geometries, pivot: [pivot.x, pivot.y, pivot.z], motion };
}

/** Door leaves that swing open on their hinges (glass leaves keep their frame and glass). */
function openLeaves(
  b: Builder,
  m: Matrix4,
  angle: number,
  [u0, u1]: [number, number],
  [y0, y1]: [number, number],
  face: number,
  count: 1 | 2,
  side: Side,
  zone: "base" | "wall",
  parts: OpenPart[],
  glass?: { frame: MatKey; glass: MatKey },
) {
  const mid = (u0 + u1) / 2;
  const leaves: { a: number; c: number; side: Side }[] =
    count === 2 ? [{ a: u0, c: mid, side: "end" }, { a: mid, c: u1, side: "start" }] : [{ a: u0, c: u1, side }];
  for (const leaf of leaves) {
    const mv = mover(b);
    const a = leaf.a + GAP;
    const c = leaf.c - GAP;
    if (glass) {
      mv.glassDoor(m, a, c, y0, y1, face, glass.frame, glass.glass);
      if (b.handle !== "gola") mv.handleAt(m, leaf.side === "end" ? c - 4 : a + 4, y0 + 14, face, "y", 16);
    } else {
      mv.leaf(m, a, c, y0, y1, face, leaf.side, zone);
    }
    // The handle sits on the free edge, so the hinge is on the other one.
    const hinge = leaf.side === "end" ? leaf.a : leaf.c;
    const turn = hinge === leaf.a ? -DOOR_OPEN : DOOR_OPEN;
    parts.push(finishPart(mv, toWorld(m, hinge, 0, face, angle), { kind: "hinge", axis: [0, 1, 0], angle: turn }));
  }
}

/** Sides, bottom and back of a drawer box (moves with its front). */
function drawerBox(mv: Builder, m: Matrix4, u0: number, u1: number, bottom: number, top: number, D: number) {
  const a = u0 + PANEL_T + 1;
  const c = u1 - PANEL_T - 1;
  const h = Math.min(top - bottom - 4, 18);
  mv.box(m, "carcass", a, a + 1.2, bottom + 2, bottom + 2 + h, 4, D - FRONT_T);
  mv.box(m, "carcass", c - 1.2, c, bottom + 2, bottom + 2 + h, 4, D - FRONT_T);
  mv.box(m, "carcass", a, c, bottom + 1.2, bottom + 2, 4, D - FRONT_T);
  mv.box(m, "carcass", a, c, bottom + 2, bottom + 2 + h, 4, 5.2);
}

function buildOpenBase(
  b: Builder,
  m: Matrix4,
  angle: number,
  p: PlacedUnit,
  dims: Dimensions,
  doorBottom: number,
  doorTop: number,
  D: number,
  side: Side,
  parts: OpenPart[],
) {
  const { unit, u0, u1 } = p;
  const baseTop = dims.baseHeight;
  const acc = unit.accessory;
  const pullout = acc === "bottle" || acc === "spice" || acc === "bin";
  const drawers = DRAWERS[unit.kind];
  const { v } = runAxes(angle);
  b.hollow(m, u0, u1, dims.plinth, baseTop, D - FRONT_T, pullout || drawers ? [] : [(dims.plinth + baseTop) / 2]);
  if (unit.kind === "sink") buildSink(b, m, u0, u1, dims, unit.sink ?? DEFAULT_SINK);
  if (unit.hob && unit.kind !== "sink") buildHob(b, m, u0, u1, dims, unit.hob, D);

  if (drawers) {
    // The drawer with the accessory opens: cutlery in the top one, plates in the bottom one.
    const which = acc === "plateDrawer" ? drawers.length - 1 : 0;
    const total = doorTop - doorBottom;
    let top = doorTop;
    drawers.forEach((f, i) => {
      const bottom = Math.max(doorBottom, top - total * f);
      if (i === which) {
        const mv = mover(b);
        mv.drawerFront(m, u0 + GAP, u1 - GAP, bottom, top, D);
        drawerBox(mv, m, u0, u1, bottom, top, D);
        if (acc === "cutlery") cutleryTray(mv, m, u0, u1, bottom + 2, D);
        if (acc === "plateDrawer") plateDrawer(mv, m, u0, u1, bottom + 2, D);
        parts.push(finishPart(mv, toWorld(m, u0, 0, 0, angle), { kind: "slide", dir: v, distance: D * 0.7 }));
      } else {
        b.drawerFront(m, u0 + GAP, u1 - GAP, bottom, top, D);
      }
      top = bottom;
    });
    return;
  }
  if (pullout) {
    const mv = mover(b);
    mv.front(m, u0 + GAP, u1 - GAP, doorBottom, doorTop, D);
    if (b.handle !== "gola") mv.handleAt(m, (u0 + u1) / 2, doorTop - 13, D, "y", 16);
    if (acc === "bottle") bottleRack(mv, m, u0, u1, dims.plinth + 2, baseTop - 4, D);
    if (acc === "spice") spiceRack(mv, m, u0, u1, dims.plinth + 2, baseTop - 4, D);
    if (acc === "bin") binPullout(mv, m, u0, u1, dims.plinth + 2, D);
    parts.push(finishPart(mv, toWorld(m, u0, 0, 0, angle), { kind: "slide", dir: v, distance: D * 0.78 }));
    return;
  }
  const two = unit.kind === "door2" || (unit.kind === "sink" && u1 - u0 >= 80);
  openLeaves(b, m, angle, [u0, u1], [doorBottom, doorTop], D, two ? 2 : 1, side, "base", parts);
}

function buildOpenWall(b: Builder, m: Matrix4, angle: number, p: PlacedUnit, dims: Dimensions, WD: number, side: Side, parts: OpenPart[]) {
  const { unit, u0, u1 } = p;
  const wb = dims.wallBottom;
  const wt = wb + dims.wallHeight;
  const h = wt - wb;
  const y0 = b.handle === "gola" ? wb - 2.5 : wb + 0.2;
  const glass = unit.kind === "glass" ? (unit.glass ?? { type: "clear" as const, frame: "black" as const, led: false }) : null;
  const rack = unit.accessory === "plateRack";
  b.hollow(m, u0, u1, wb, wt, WD - FRONT_T, rack ? [wb + h * 0.62] : [wb + h / 3, wb + (2 * h) / 3]);
  if (glass?.led) {
    b.box(m, "cabLed", u0 + 3, u1 - 3, wt - PANEL_T - 0.6, wt - PANEL_T - 0.1, WD - 9, WD - 6);
    b.plane(m, "cabGlow", u0 + PANEL_T, u1 - PANEL_T, wb + PANEL_T, wt - PANEL_T, 1.2, "vertical");
  }
  if (rack) plateRack(b, m, u0, u1, wb + PANEL_T, WD);
  if (unit.kind === "lift") {
    const mv = mover(b);
    mv.flap(m, u0, u1, wb, wt, WD);
    parts.push(finishPart(mv, toWorld(m, u0, wt, WD, angle), { kind: "hinge", axis: runAxes(angle).u, angle: -1.9 }));
    return;
  }
  const two = unit.kind === "door2" || (!!glass && u1 - u0 >= 80);
  openLeaves(b, m, angle, [u0, u1], [y0, wt - 0.2], WD, two ? 2 : 1, side, "wall", parts, glass ? { frame: FRAME_KEYS[glass.frame], glass: GLASS_KEYS[glass.type] } : undefined);
}

/** Tall pantry, lower door open: pull-out shelves slide out, or the door swings. */
function buildOpenTall(b: Builder, m: Matrix4, angle: number, [t0, t1]: [number, number], dims: Dimensions, side: Side, accessory: AccessoryId | null | undefined, parts: OpenPart[]) {
  const D = dims.baseDepth;
  const H = dims.tallHeight;
  const split = dims.wallBottom;
  b.zone = "lower";
  b.box(m, "carcass", t0, t1, 0, dims.plinth, 0, D - 5);
  b.box(m, "front", t0, t0 + PANEL_T, 0, H, 0, D);
  b.box(m, "front", t1 - PANEL_T, t1, 0, H, 0, D);
  b.box(m, "front", t0 + PANEL_T, t1 - PANEL_T, H - PANEL_T, H, 0, D - FRONT_T);
  const u0 = t0 + PANEL_T;
  const u1 = t1 - PANEL_T;
  b.box(m, "carcass", u0, u1, dims.plinth, dims.plinth + PANEL_T, 0, D - FRONT_T);
  b.box(m, "carcass", u0, u1, dims.plinth, split, 0, 1);
  b.box(m, "carcass", u0, u1, split, H - PANEL_T, 0, D - FRONT_T);
  b.front(m, u0 + GAP, u1 - GAP, split + 0.2, H - PANEL_T - 0.2, D);
  const hu = side === "end" ? u1 - 4 : u0 + 4;
  if (b.handle !== "gola") b.handleAt(m, hu, split + 0.2 + 6 + 10, D, "y", 20);
  if (accessory === "pantryPullout") {
    const mv = mover(b);
    mv.front(m, u0 + GAP, u1 - GAP, dims.plinth + 0.5, split - 0.2, D);
    if (b.handle !== "gola") mv.handleAt(m, hu, split - 0.2 - 6 - 15, D, "y", 30);
    pantryShelves(mv, m, u0, u1, dims.plinth + 4, split - 6, D);
    parts.push(finishPart(mv, toWorld(m, u0, 0, 0, angle), { kind: "slide", dir: runAxes(angle).v, distance: D * 0.8 }));
    return;
  }
  for (const y of [40, 75, 110]) b.box(m, "carcass", u0, u1, y, y + PANEL_T, 1, D - FRONT_T - 1);
  const mv = mover(b);
  mv.front(m, u0 + GAP, u1 - GAP, dims.plinth + 0.5, split - 0.2, D);
  if (b.handle !== "gola") mv.handleAt(m, hu, split - 0.2 - 6 - 15, D, "y", 30);
  const hinge = side === "end" ? u0 : u1;
  parts.push(finishPart(mv, toWorld(m, hinge, 0, D, angle), { kind: "hinge", axis: [0, 1, 0], angle: hinge === u0 ? -DOOR_OPEN : DOOR_OPEN }));
}

/**
 * Magic corner: two wire trays come out of the blind corner diagonally,
 * into the room (towards the free side of the corner).
 */
function buildOpenCorner(b: Builder, m: Matrix4, angle: number, u0: number, u1: number, dims: Dimensions, atEnd: boolean, parts: OpenPart[]) {
  const mv = mover(b);
  const D = dims.baseDepth;
  for (const y of [dims.plinth + 12, dims.plinth + 44]) {
    mv.box(m, "steel", u0 + 4, u1 - 4, y, y + 0.8, 8, D - 6);
    mv.box(m, "steel", u0 + 4, u1 - 4, y, y + 7, D - 6.6, D - 6);
    mv.box(m, "steel", u0 + 4, u0 + 4.6, y, y + 7, 8, D - 6);
    mv.box(m, "steel", u1 - 4.6, u1 - 4, y, y + 7, 8, D - 6);
  }
  const { u, v } = runAxes(angle);
  const s = atEnd ? -1 : 1;
  const dir: [number, number, number] = [(s * u[0] + v[0]) / Math.SQRT2, 0, (s * u[2] + v[2]) / Math.SQRT2];
  parts.push(finishPart(mv, toWorld(m, u0, 0, 0, angle), { kind: "slide", dir, distance: 75 }));
}

/* Accessory contents: plain boxes and cylinders, a handful of each. */

function bottleRack(bb: Builder, m: Matrix4, u0: number, u1: number, y0: number, y1: number, D: number) {
  const cu = (u0 + u1) / 2;
  const levels = [y0 + 2, y0 + (y1 - y0) * 0.52];
  for (const y of levels) {
    bb.box(m, "steel", u0 + 3, u1 - 3, y, y + 0.6, 6, D - 4);
    const rows = Math.max(2, Math.floor((D - 12) / 9));
    for (let r = 0; r < rows; r++) {
      const v = 9 + r * 9;
      bb.cyl(m, "glassSmoked", "y", [cu, y + 12.6, v], Math.min(3.4, (u1 - u0) / 2 - 3), 24, 14);
      bb.cyl(m, "glassSmoked", "y", [cu, y + 28, v], 1.1, 7, 10);
    }
  }
  bb.box(m, "steel", u0 + 3, u0 + 3.6, y0, y1 - 6, D - 6, D - 4);
  bb.box(m, "steel", u1 - 3.6, u1 - 3, y0, y1 - 6, D - 6, D - 4);
}

function spiceRack(bb: Builder, m: Matrix4, u0: number, u1: number, y0: number, y1: number, D: number) {
  const cols = u1 - u0 >= 20 ? 2 : 1;
  const step = (y1 - y0) / 3;
  for (let k = 0; k < 3; k++) {
    const y = y0 + k * step;
    bb.box(m, "steel", u0 + 3, u1 - 3, y, y + 0.6, 6, D - 4);
    for (let c = 0; c < cols; c++) {
      const u = cols === 1 ? (u0 + u1) / 2 : u0 + (u1 - u0) * (c === 0 ? 0.3 : 0.7);
      for (let r = 0; r < 5; r++) {
        const v = 9 + r * 8.5;
        bb.cyl(m, "glassClear", "y", [u, y + 4.8, v], 2.4, 8.4, 12);
        bb.cyl(m, "gola", "y", [u, y + 9.6, v], 2.5, 1.4, 12);
      }
    }
  }
}

function binPullout(bb: Builder, m: Matrix4, u0: number, u1: number, y0: number, D: number) {
  const a = u0 + 4;
  const c = u1 - 4;
  bb.box(m, "steel", a, c, y0, y0 + 1, 5, D - 4);
  for (const [v0, v1] of [[6, D / 2 - 1], [D / 2 + 1, D - 5]] as const) {
    bb.box(m, "gola", a + 1, c - 1, y0 + 1, y0 + 36, v0, v1);
    bb.box(m, "steel", a + 1, c - 1, y0 + 36, y0 + 37, v0, v1);
  }
}

function cutleryTray(bb: Builder, m: Matrix4, u0: number, u1: number, y: number, D: number) {
  const a = u0 + PANEL_T + 2.5;
  const c = u1 - PANEL_T - 2.5;
  bb.box(m, "frameBronze", a, c, y, y + 0.6, 6, D - 4);
  const n = Math.max(2, Math.floor((c - a) / 9));
  for (let k = 1; k < n; k++) bb.box(m, "steel", a + ((c - a) * k) / n - 0.3, a + ((c - a) * k) / n + 0.3, y, y + 5, 6, D - 4);
  bb.box(m, "steel", a, c, y, y + 5, 6, 6.6);
}

function plateDrawer(bb: Builder, m: Matrix4, u0: number, u1: number, y: number, D: number) {
  const stacks = u1 - u0 >= 80 ? 3 : 2;
  for (let k = 0; k < stacks; k++) {
    const u = u0 + ((u1 - u0) * (k + 0.5)) / stacks;
    for (let i = 0; i < 6; i++) bb.cyl(m, "ceiling", "y", [u, y + 1 + i * 1.6, D / 2], 11, 1.2, 24);
    for (const [du, dv] of [[-13, 0], [13, 0], [0, -13], [0, 13]] as const) bb.cyl(m, "steel", "y", [u + du, y + 6, D / 2 + dv], 0.8, 12, 8);
  }
}

function plateRack(bb: Builder, m: Matrix4, u0: number, u1: number, y: number, WD: number) {
  bb.box(m, "steel", u0 + 3, u1 - 3, y + 1, y + 1.6, 4, WD - 5);
  for (let u = u0 + 6; u < u1 - 5; u += 3.2) bb.cyl(m, "ceiling", "u", [u, y + 13, WD / 2 - 1], 11.5, 0.8, 24);
}

function pantryShelves(bb: Builder, m: Matrix4, u0: number, u1: number, y0: number, y1: number, D: number) {
  const n = 4;
  const colours: MatKey[] = ["ceiling", "frameBronze", "gola", "ceiling"];
  for (let k = 0; k < n; k++) {
    const y = y0 + ((y1 - y0) * k) / n;
    bb.box(m, "steel", u0 + 2, u1 - 2, y, y + 0.8, 5, D - 4);
    bb.box(m, "steel", u0 + 2, u1 - 2, y, y + 6, D - 4.6, D - 4);
    for (let j = 0; j < 3; j++) {
      const v0 = 8 + j * 15;
      bb.box(m, colours[(k + j) % colours.length], u0 + 6, u1 - 6, y + 0.8, y + 0.8 + 10 + ((k + j) % 3) * 4, v0, v0 + 11);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Builder                                                              */
/* ------------------------------------------------------------------ */

type ZonedKey = "front" | "carcass";
const ZONE_KEYS: Record<Zone, Record<ZonedKey, MatKey>> = {
  upper: { front: "frontUpper", carcass: "carcassUpper" },
  lower: { front: "frontLower", carcass: "carcassLower" },
  island: { front: "frontIsland", carcass: "carcassIsland" },
};

class Builder {
  private parts = new Map<MatKey, BufferGeometry[]>();
  zone: Zone = "lower";

  constructor(
    readonly dims: Dimensions,
    readonly door: DoorStyleId,
    readonly handle: HandleTypeId,
    /** Open shelves have a colour of their own ("shelf" material). */
    readonly shelves = false,
  ) {}

  /** Material of open-shelf units. */
  get shelfKey(): "shelf" | "carcass" {
    return this.shelves ? "shelf" : "carcass";
  }

  private resolve(key: MatKey | ZonedKey): MatKey {
    return key === "front" || key === "carcass" ? ZONE_KEYS[this.zone][key] : key;
  }

  private push(key: MatKey, g: BufferGeometry) {
    if (TEXTURED.has(key)) worldUV(g);
    const list = this.parts.get(key);
    if (list) list.push(g);
    else this.parts.set(key, [g]);
  }

  /** Axis-aligned box in run space, given by its extents. */
  box(m: Matrix4, key: MatKey | ZonedKey, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) {
    const w = u1 - u0;
    const h = y1 - y0;
    const d = v1 - v0;
    if (w <= 0.01 || h <= 0.01 || d <= 0.01) return;
    const g = new BoxGeometry(w, h, d);
    g.translate(u0 + w / 2, y0 + h / 2, v0 + d / 2);
    g.applyMatrix4(m);
    this.push(this.resolve(key), g);
  }

  /**
   * Gradient plane with 0..1 UVs. "vertical": facing +v at depth `c`, spanning
   * u0..u1 and a..b in height, v = 1 at the top. "flat": lying at height `c`,
   * spanning u0..u1 and a..b in depth, v = 1 at the wall side.
   */
  plane(m: Matrix4, key: MatKey, u0: number, u1: number, a: number, b: number, c: number, kind: "vertical" | "flat") {
    const w = u1 - u0;
    const h = b - a;
    if (w <= 0.5 || h <= 0.5) return;
    const g = new PlaneGeometry(w, h);
    if (kind === "vertical") g.translate(u0 + w / 2, a + h / 2, c);
    else {
      g.rotateX(-Math.PI / 2);
      g.translate(u0 + w / 2, c, a + h / 2);
    }
    g.applyMatrix4(m);
    this.push(key, g);
  }

  cyl(m: Matrix4, key: MatKey, axis: "u" | "y" | "v", [u, y, v]: [number, number, number], radius: number, length: number, segments = 10) {
    const g = new CylinderGeometry(radius, radius, length, segments);
    if (axis === "u") g.rotateZ(Math.PI / 2);
    if (axis === "v") g.rotateX(Math.PI / 2);
    g.translate(u, y, v);
    g.applyMatrix4(m);
    this.push(key, g);
  }

  /**
   * A room wall: a plane in the frame `m` (local x along the wall, facing
   * +z into the room), with its openings: windows (reveal, aluminium frame,
   * sill trim and a bright sky panel outside) and doors (reveal, frame and
   * light beyond).
   */
  wall(m: Matrix4, length: number, height: number, openings: WallOpening[] = []) {
    const add = (x0: number, x1: number, y0: number, y1: number) => {
      if (x1 - x0 < 0.5 || y1 - y0 < 0.5) return;
      const g = new PlaneGeometry(x1 - x0, y1 - y0);
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
      g.applyMatrix4(m);
      this.push("wall", g);
    };
    const ops = openings
      .map((o) => ({ ...o, u0: Math.max(0, o.u0), u1: Math.min(length, o.u1) }))
      .filter((o) => o.u1 - o.u0 > 1)
      .sort((a, b) => a.u0 - b.u0);
    let x = 0;
    for (const o of ops) {
      const h0 = Math.max(o.u0, x);
      if (o.u1 - h0 < 1) continue;
      add(x, h0, 0, height);
      add(h0, o.u1, 0, o.sill);
      add(h0, o.u1, o.top, height);
      this.opening(m, { ...o, u0: h0 });
      x = o.u1;
    }
    add(x, length, 0, height);
  }

  private opening(m: Matrix4, { u0: h0, u1: h1, sill, top, door }: WallOpening) {
    // Reveal (15 cm deep), frame and sky.
    const depth = 15;
    this.box(m, "wall", h0 - 1, h0, sill, top, -depth, 0);
    this.box(m, "wall", h1, h1 + 1, sill, top, -depth, 0);
    if (sill > 0) this.box(m, "wall", h0, h1, sill - 1, sill, -depth, 0);
    this.box(m, "wall", h0, h1, top, top + 1, -depth, 0);
    const f = 4.5;
    this.box(m, "frame", h0, h0 + f, sill, top, -9, -5);
    this.box(m, "frame", h1 - f, h1, sill, top, -9, -5);
    this.box(m, "frame", h0, h1, top - f, top, -9, -5);
    if (door) {
      // Door frame (architrave) on the room side.
      this.box(m, "frame", h0 - 6, h0, 0, top + 6, 0, 1.5);
      this.box(m, "frame", h1, h1 + 6, 0, top + 6, 0, 1.5);
      this.box(m, "frame", h0, h1, top, top + 6, 0, 1.5);
    } else {
      this.box(m, "frame", h0, h1, sill, sill + f, -9, -5);
      if (h1 - h0 > 70) this.box(m, "frame", (h0 + h1) / 2 - 2, (h0 + h1) / 2 + 2, sill, top, -9, -5);
      this.box(m, "frame", h0 - 3, h1 + 3, sill - 3, sill, -2, 5);
    }
    // Just behind the opening, so it never shows over the top of the wall.
    const sky = new PlaneGeometry(h1 - h0 + 24, top - sill + 24);
    sky.translate((h0 + h1) / 2, (sill + top) / 2, -20);
    sky.applyMatrix4(m);
    this.push("sky", sky);
  }

  ceiling(x0: number, x1: number, depth: number, height: number) {
    const g = new PlaneGeometry(x1 - x0, depth);
    g.rotateX(Math.PI / 2);
    g.translate((x0 + x1) / 2, height, depth / 2);
    this.push("ceiling", g);
  }

  /** One door or drawer front (flat, shaker, classic or frame) whose face sits at v = face. */
  front(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number) {
    const back = face - FRONT_T;
    if (this.door === "flat") {
      this.box(m, "front", u0, u1, y0, y1, back, face);
      return;
    }
    if (this.door === "classic") {
      this.classicFront(m, u0, u1, y0, y1, face);
      return;
    }
    if (this.door === "frame") {
      // Aluminium profile (handle colour) around back-painted glass in the cabinet colour.
      const f = Math.min(2.4, 0.2 * Math.min(u1 - u0, y1 - y0));
      this.box(m, "handle", u0, u0 + f, y0, y1, back, face);
      this.box(m, "handle", u1 - f, u1, y0, y1, back, face);
      this.box(m, "handle", u0 + f, u1 - f, y0, y0 + f, back, face);
      this.box(m, "handle", u0 + f, u1 - f, y1 - f, y1, back, face);
      this.box(m, "front", u0 + f, u1 - f, y0 + f, y1 - f, back, face - 0.7);
      this.box(m, "glassClear", u0 + f, u1 - f, y0 + f, y1 - f, face - 0.7, face - 0.5);
      return;
    }
    // Shaker: 6 cm frame (narrower on short drawer fronts) around a recessed panel.
    const f = Math.min(this.dims.shakerFrame, 0.24 * Math.min(u1 - u0, y1 - y0));
    this.box(m, "front", u0, u0 + f, y0, y1, back, face);
    this.box(m, "front", u1 - f, u1, y0, y1, back, face);
    this.box(m, "front", u0 + f, u1 - f, y0, y0 + f, back, face);
    this.box(m, "front", u0 + f, u1 - f, y1 - f, y1, back, face);
    this.box(m, "front", u0 + f, u1 - f, y0 + f, y1 - f, back, face - 0.8);
  }

  /**
   * Classic door: raised panel in a frame, the top rail arched on doors (the
   * panel rises towards the middle), straight on drawer fronts. The arch is
   * built from narrow slices.
   */
  private classicFront(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number) {
    const back = face - FRONT_T;
    const w = u1 - u0;
    const h = y1 - y0;
    const f = Math.min(7, 0.22 * Math.min(w, h));
    this.box(m, "front", u0, u0 + f, y0, y1, back, face);
    this.box(m, "front", u1 - f, u1, y0, y1, back, face);
    this.box(m, "front", u0 + f, u1 - f, y0, y0 + f, back, face);
    const i0 = u0 + f;
    const i1 = u1 - f;
    const arch = h >= 40 && w >= 25;
    const rise = arch ? Math.min(9, h * 0.12) : 0;
    const n = arch ? Math.max(5, Math.min(15, Math.round((i1 - i0) / 2.5))) : 1;
    const bevel = Math.min(3, 0.14 * Math.min(i1 - i0, h - 2 * f));
    for (let k = 0; k < n; k++) {
      const a = i0 + ((i1 - i0) * k) / n;
      const c = i0 + ((i1 - i0) * (k + 1)) / n;
      const x = ((a + c) / 2 - (i0 + i1) / 2) / ((i1 - i0) / 2);
      const panelTop = y1 - f - rise * x * x;
      this.box(m, "front", a, c, panelTop, y1, back, face);
      // Bevelled border (recessed), then the raised field.
      this.box(m, "front", a, c, y0 + f, panelTop, back, face - 0.9);
      const fa = Math.max(a, i0 + bevel);
      const fc = Math.min(c, i1 - bevel);
      if (fc - fa > 0.2 && panelTop - bevel > y0 + f + bevel) this.box(m, "front", fa, fc, y0 + f + bevel, panelTop - bevel, back, face - 0.25);
    }
  }

  /**
   * An open-fronted cabinet: sides, back, top, bottom and shelves at the
   * given heights, in the zone's carcass material (fronts at depth `face`).
   */
  hollow(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number, shelves: number[] = [], key: "carcass" | "shelf" = "carcass") {
    const t = PANEL_T;
    this.box(m, key, u0, u0 + t, y0, y1, 0, face);
    this.box(m, key, u1 - t, u1, y0, y1, 0, face);
    this.box(m, key, u0 + t, u1 - t, y0, y0 + t, 0, face);
    this.box(m, key, u0 + t, u1 - t, y1 - t, y1, 0, face);
    this.box(m, key, u0 + t, u1 - t, y0 + t, y1 - t, 0, 1);
    for (const y of shelves) this.box(m, key, u0 + t, u1 - t, y - t / 2, y + t / 2, 1, face - 1);
  }

  /** Glass door: a slim metal frame (face at v = face) around a glass pane. */
  glassDoor(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number, frame: MatKey, glass: MatKey) {
    const f = 2.2;
    const back = face - FRONT_T;
    this.box(m, frame, u0, u0 + f, y0, y1, back, face);
    this.box(m, frame, u1 - f, u1, y0, y1, back, face);
    this.box(m, frame, u0 + f, u1 - f, y0, y0 + f, back, face);
    this.box(m, frame, u0 + f, u1 - f, y1 - f, y1, back, face);
    this.box(m, glass, u0 + f, u1 - f, y0 + f, y1 - f, face - 1.2, face - 0.8);
  }

  /** Door(s) for one cabinet: one leaf, or a pair. */
  doors(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number, side: Side, zone: "base" | "wall", count: 1 | 2 = 1) {
    const w = u1 - u0;
    const leaves: { a: number; b: number; side: Side }[] =
      count === 2
        ? [
            { a: u0, b: u0 + w / 2, side: "end" },
            { a: u0 + w / 2, b: u1, side: "start" },
          ]
        : [{ a: u0, b: u1, side }];
    for (const leaf of leaves) this.leaf(m, leaf.a + GAP, leaf.b - GAP, y0, y1, face, leaf.side, zone);
  }

  /** One door leaf [a, c] with its handle on the `side` edge. */
  leaf(m: Matrix4, a: number, c: number, y0: number, y1: number, face: number, side: Side, zone: "base" | "wall") {
    this.front(m, a, c, y0, y1, face);
    if (this.handle === "gola") return;
    const hu = side === "end" ? c - 4 : a + 4;
    if (this.handle === "knob") {
      this.knobAt(m, hu, zone === "base" ? y1 - 6 : y0 + 6, face);
    } else {
      const len = 16;
      this.handleAt(m, hu, zone === "base" ? y1 - 5 - len / 2 : y0 + 5 + len / 2, face, "y", len);
    }
  }

  /** A stack of drawers; `parts` are height fractions from the top. */
  drawers(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number, parts: number[]) {
    const a = u0 + GAP;
    const c = u1 - GAP;
    const total = y1 - y0;
    let top = y1;
    for (const p of parts) {
      const h = total * p;
      const bottom = Math.max(y0, top - h);
      this.drawerFront(m, a, c, bottom, top, face);
      top = bottom;
    }
  }

  /** One drawer front between `bottom` and `top`, with its handle. */
  drawerFront(m: Matrix4, a: number, c: number, bottom: number, top: number, face: number) {
    this.front(m, a, c, bottom + GAP, top - GAP, face);
    if (this.handle === "gola") return;
    const yc = top - GAP - Math.min(5, (top - bottom) / 2);
    if (this.handle === "knob") this.knobAt(m, (a + c) / 2, yc, face);
    else this.handleAt(m, (a + c) / 2, yc, face, "u", Math.min(32, Math.max(12, (c - a) * 0.45)));
  }

  /** Lift-up front (above the hood or the fridge), handle along the bottom edge. */
  flap(m: Matrix4, u0: number, u1: number, y0: number, y1: number, face: number) {
    const a = u0 + GAP;
    const c = u1 - GAP;
    const bottom = this.handle === "gola" ? y0 - 2.5 : y0 + 0.2;
    this.front(m, a, c, bottom, y1 - 0.2, face);
    if (this.handle === "bar" || this.handle === "slim" || this.handle === "curved") this.handleAt(m, (a + c) / 2, y0 + 4, face, "u", 24);
    if (this.handle === "knob") this.knobAt(m, (a + c) / 2, y0 + 5, face);
  }

  /** Handle centred at (u, y) on a front whose face is at v = face: bar, slim bar, bow or knob (none for push-to-open). */
  handleAt(m: Matrix4, u: number, y: number, face: number, axis: "u" | "y", length: number) {
    if (this.handle === "push") return;
    if (this.handle === "knob") {
      this.knobAt(m, u, y, face);
      return;
    }
    if (this.handle === "curved") {
      this.bowAt(m, u, y, face, axis, Math.min(length, 14));
      return;
    }
    if (this.handle === "slim") {
      // Long, thin bar close to the front.
      const len = length * 1.25;
      this.cyl(m, "handle", axis, [u, y, face + 2], 0.35, len, 10);
      const inset = len / 2 - 1.5;
      for (const s of [-inset, inset]) {
        const p: [number, number, number] = axis === "y" ? [u, y + s, face + 1] : [u + s, y, face + 1];
        this.cyl(m, "handle", "v", p, 0.3, 2, 8);
      }
      return;
    }
    const out = face + 2.6;
    this.cyl(m, "handle", axis, [u, y, out], 0.55, length, 10);
    const inset = length / 2 - 1.5;
    for (const s of [-inset, inset]) {
      const p: [number, number, number] = axis === "y" ? [u, y + s, face + 1.3] : [u + s, y, face + 1.3];
      this.cyl(m, "handle", "v", p, 0.4, 2.6, 8);
    }
  }

  /** Classic bow handle: an arc standing off the front, with two round feet. */
  bowAt(m: Matrix4, u: number, y: number, face: number, axis: "u" | "y", length: number) {
    const at = (s: number, v: number): [number, number, number] => (axis === "y" ? [u, y + s, v] : [u + s, y, v]);
    const n = 8;
    let prev = at(-length / 2, face + 0.5);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const p = at(-length / 2 + length * t, face + 0.5 + 2.4 * Math.sin(Math.PI * t));
      this.seg(m, "handle", prev, p, 0.5);
      prev = p;
    }
    for (const s of [-length / 2, length / 2]) this.cyl(m, "handle", "v", at(s, face + 0.4), 0.85, 0.8, 12);
  }

  /** Cylinder between two points (run space). */
  seg(m: Matrix4, key: MatKey, a: [number, number, number], c: [number, number, number], radius: number) {
    const from = new Vector3(...a);
    const dir = new Vector3(...c).sub(from);
    const len = dir.length();
    if (len < 0.01) return;
    const g = new CylinderGeometry(radius, radius, len + radius, 8);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()));
    g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
    g.applyMatrix4(m);
    this.push(key, g);
  }

  knobAt(m: Matrix4, u: number, y: number, face: number) {
    this.cyl(m, "handle", "v", [u, y, face + 1], 0.8, 2, 12);
    this.cyl(m, "handle", "v", [u, y, face + 2.4], 1.5, 0.9, 16);
  }

  merge(): Partial<Record<MatKey, BufferGeometry>> {
    const out: Partial<Record<MatKey, BufferGeometry>> = {};
    for (const [key, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      merged.clearGroups();
      merged.computeBoundingSphere();
      out[key] = merged;
    }
    return out;
  }
}

const _size = new Vector3();

/**
 * World-space UVs in centimetres, so wood grain and marble veins run
 * continuously across neighbouring doors and worktops. For each face the
 * texture's v axis follows the longer side of the piece: grain runs up a
 * door, along a worktop, and along each rail and stile of a shaker frame.
 */
function worldUV(g: BufferGeometry) {
  g.computeBoundingBox();
  g.boundingBox!.getSize(_size);
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = g.attributes.uv;
  const ext = [_size.x, _size.y, _size.z];
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    let p: number;
    let q: number;
    if (nx >= ny && nx >= nz) {
      p = 1;
      q = 2;
    } else if (ny >= nz) {
      p = 0;
      q = 2;
    } else {
      p = 0;
      q = 1;
    }
    const vAxis = ext[p] >= ext[q] ? p : q;
    const uAxis = vAxis === p ? q : p;
    const coord = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    uv.setXY(i, coord[uAxis], coord[vAxis]);
  }
  uv.needsUpdate = true;
}

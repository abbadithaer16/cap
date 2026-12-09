/**
 * Fit checks for the island and the fridge. Kept free of three.js so the
 * configurator UI can use them without pulling the 3D engine into the
 * page's first bundle.
 */
import { measuredFridgeSlot, measuredIsland } from "./room";
import type { Dimensions, KitchenState } from "./types";

/** Walkway between the cabinet runs and the island, cm. */
export const AISLE = 110;
export const ISLAND_DEPTH = 90;
/** Seating overhang on the room side of the island, cm. */
export const ISLAND_OVERHANG = 25;
/** Side-by-side fridge (90 cm) plus a 1.8 cm housing panel each side. */
export const FRIDGE_STEEL_SLOT = 93.6;
export const FRIDGE_INTEGRATED_SLOT = 60;
/** Chairs around the dining table, by table shape. */
export const TABLE_CHAIRS = { rect: 4, round: 3 } as const;

export interface IslandSlot {
  /** number of 60 cm modules */
  n: number;
  x0: number;
  z0: number;
  length: number;
  /** stools / pendants that suit this length */
  stools: number;
  pendants: number;
  /** Cabinet depth, cm (ISLAND_DEPTH, or from the measured island width). */
  depth: number;
}

/** Floor stretch (x, cm) where an island can stand, given the layout and walls. */
export function islandRange(state: KitchenState, dims: Dimensions): [number, number] {
  const [A] = state.walls;
  if (state.layout === "I") return [20, A - 20];
  if (state.layout === "L") return [dims.baseDepth + 90, A - 10];
  return [dims.baseDepth + 90, A - dims.baseDepth - 90];
}

/** Longest island, cm: what the floor allows, at most 300. */
export function islandMaxLength(state: KitchenState, dims: Dimensions) {
  // Measured rooms: the island is as long as measured.
  if (state.room) return measuredIsland(state, dims)?.length ?? 0;
  const [x0, x1] = islandRange(state, dims);
  return Math.min(300, x1 - x0);
}

/**
 * Island size and position. Uses the visitor's island cabinets when they
 * fit, otherwise up to four 60 cm modules. Null when no island fits.
 */
export function islandSlot(state: KitchenState, dims: Dimensions): IslandSlot | null {
  const M = dims.module;
  if (state.room) {
    const m = measuredIsland(state, dims);
    if (!m) return null;
    const n = Math.max(1, Math.round(m.length / M));
    return { n, x0: m.x0, z0: m.z0, length: m.length, depth: m.depth, stools: Math.min(4, Math.max(2, n)), pendants: m.length >= 170 ? 3 : 2 };
  }
  const [x0, x1] = islandRange(state, dims);
  if (x1 - x0 < 2 * M) return null;
  const units = state.cabinets?.island?.base;
  const custom = units?.length ? units.reduce((a, u) => a + u.w, 0) : 0;
  const length = custom >= M && custom <= islandMaxLength(state, dims) + 0.5 ? custom : Math.min(4, Math.floor((x1 - x0) / M)) * M;
  const n = Math.max(1, Math.round(length / M));
  const cx = (x0 + x1) / 2;
  return {
    n,
    x0: cx - length / 2,
    z0: dims.baseDepth + AISLE,
    length,
    stools: Math.min(4, Math.max(2, Math.round(length / M))),
    pendants: length >= 170 ? 3 : 2,
    depth: ISLAND_DEPTH,
  };
}

/** Usable stretch of the main wall for base units (after blind corners), cm. */
export function mainWallRange(state: KitchenState, dims: Dimensions): [number, number] {
  const [A] = state.walls;
  const D = dims.baseDepth;
  if (state.layout === "I") return [0, A];
  if (state.layout === "L") return [D, A];
  return [D, A - D];
}

/** Free base length the main wall needs besides the fridge (sink / hob + a landing). */
function mainWallNeeds(state: KitchenState, dims: Dimensions) {
  return state.layout === "I" ? 3 * dims.module : dims.module + 30;
}

export interface FridgeFit {
  /** The slot on the main wall, or null if there is no fridge or it does not fit. */
  slot: [number, number] | null;
  /** When it does not fit: the main wall length (cm) that would make it fit. */
  neededWall: number | null;
}

export function fridgeFit(state: KitchenState, dims: Dimensions): FridgeFit {
  if (state.fridge === "none") return { slot: null, neededWall: null };
  // Measured rooms: wherever room.ts placed it (the measurements step says when it does not fit).
  if (state.room) return { slot: measuredFridgeSlot(state, dims), neededWall: null };
  const width = state.fridge === "steel" ? FRIDGE_STEEL_SLOT : FRIDGE_INTEGRATED_SLOT;
  const [f0, f1] = mainWallRange(state, dims);
  const free = f1 - f0 - width;
  const need = mainWallNeeds(state, dims);
  if (free < need) {
    const needed = Math.ceil((state.walls[0] + (need - free)) / 10) * 10;
    return { slot: null, neededWall: needed };
  }
  const slot: [number, number] = state.fridgePosition === "start" ? [f0, f0 + width] : [f1 - width, f1];
  return { slot, neededWall: null };
}

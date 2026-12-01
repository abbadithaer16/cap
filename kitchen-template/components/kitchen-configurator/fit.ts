/**
 * Fit checks for the island and the fridge. Kept free of three.js so the
 * configurator UI can use them without pulling the 3D engine into the
 * page's first bundle.
 */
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
}

/** How many 60 cm island modules fit, and where. Null when it does not fit. */
export function islandSlot(state: KitchenState, dims: Dimensions): IslandSlot | null {
  const [A] = state.walls;
  const M = dims.module;
  let x0: number;
  let x1: number;
  if (state.layout === "I") {
    x0 = 20;
    x1 = A - 20;
  } else if (state.layout === "L") {
    x0 = dims.baseDepth + 90;
    x1 = A - 10;
  } else {
    x0 = dims.baseDepth + 90;
    x1 = A - dims.baseDepth - 90;
  }
  const n = Math.min(4, Math.floor((x1 - x0) / M));
  if (n < 2) return null;
  const length = n * M;
  const cx = (x0 + x1) / 2;
  return {
    n,
    x0: cx - length / 2,
    z0: dims.baseDepth + AISLE,
    length,
    stools: Math.min(4, Math.max(2, n)),
    pendants: n >= 3 ? 3 : 2,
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

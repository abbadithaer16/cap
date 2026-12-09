import { sanitizeCabinets } from "./layout";
import { ROOM_LIMITS, defaultRoom, sanitizeRoom } from "./room";
import type {
  CabinetColor,
  ColorRef,
  ConfiguratorText,
  Dimensions,
  KitchenConfiguratorConfig,
  KitchenState,
} from "./types";

const HEX = /^#[0-9a-f]{6}$/i;

/** Standard cabinet proportions in centimetres. */
export const DEFAULT_DIMENSIONS: Dimensions = {
  baseHeight: 87,
  baseDepth: 60,
  plinth: 10,
  worktop: 3,
  wallHeight: 70,
  wallDepth: 35,
  wallBottom: 145,
  tallHeight: 220,
  module: 60,
  shakerFrame: 6,
  ceiling: 270,
};

export function resolveDimensions(config: KitchenConfiguratorConfig): Dimensions {
  return { ...DEFAULT_DIMENSIONS, ...(config.dimensions ?? {}) };
}

/** Fill any missing field from the default design and clamp the walls. */
export function normalizeState(state: Partial<KitchenState>, config: KitchenConfiguratorConfig): KitchenState {
  const merged: KitchenState = {
    ...config.defaultState,
    ...state,
    colors: { ...config.defaultState.colors, ...(state.colors ?? {}) },
  };
  // Measured rooms take real lengths (wider limits than the sliders).
  const [min, max] = merged.room ? ROOM_LIMITS.wall : [config.wallLength.min, config.wallLength.max];
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)));
  merged.walls = [clamp(merged.walls[0]), clamp(merged.walls[1]), clamp(merged.walls[2])];
  if (!merged.room && merged.layout === "P") merged.layout = "L";
  return merged;
}

/** The first design of the configurator: with a room of default sizes when the measurements step is on. */
export function startState(config: KitchenConfiguratorConfig): KitchenState {
  const s = normalizeState(config.defaultState, config);
  return config.realMeasurements ? normalizeState({ ...s, room: s.room ?? defaultRoom() }, config) : s;
}

export function isCustomColor(ref: ColorRef) {
  return ref.startsWith("#");
}

/** Catalogue entry for a colour id, or a painted colour for a custom hex. */
export function findColor(config: KitchenConfiguratorConfig, ref: ColorRef): CabinetColor {
  if (isCustomColor(ref)) return { id: ref, label: ref.toUpperCase(), kind: "paint", color: ref };
  for (const g of config.colorGroups) {
    const hit = g.colors.find((c) => c.id === ref);
    if (hit) return hit;
  }
  return config.colorGroups[0].colors[0];
}

/** "Sage", or "Custom colour (#A1B2C3)" for a custom colour. */
export function colorName(config: KitchenConfiguratorConfig, ref: ColorRef, text: ConfiguratorText) {
  return isCustomColor(ref) ? `${text.customColorLabel} (${ref.toUpperCase()})` : findColor(config, ref).label;
}

/**
 * Rebuilds a design saved earlier (sessionStorage, e.g. across a language
 * switch). Unknown or invalid values fall back to the default design.
 */
export function sanitizeState(raw: unknown, config: KitchenConfiguratorConfig): KitchenState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const d = config.defaultState;
  const ids = (list: { id: string }[]) => list.map((o) => o.id);
  const colorIds = config.colorGroups.flatMap((g) => ids(g.colors));
  const pick = <T,>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback;
  const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
  const color = (value: unknown, fallback: string) =>
    typeof value === "string" && (HEX.test(value) || colorIds.includes(value)) ? value : fallback;
  const walls = Array.isArray(r.walls) && r.walls.length === 3 && r.walls.every((w) => Number.isFinite(w)) ? r.walls : d.walls;
  const colors = (r.colors && typeof r.colors === "object" ? r.colors : {}) as Record<string, unknown>;

  return normalizeState(
    {
      layout: pick(r.layout, config.realMeasurements ? [...ids(config.layouts), "P"] : ids(config.layouts), d.layout) as KitchenState["layout"],
      walls: walls as KitchenState["walls"],
      island: bool(r.island, d.island),
      door: pick(r.door, ids(config.doorStyles), d.door) as KitchenState["door"],
      colors: {
        upper: color(colors.upper, d.colors.upper),
        lower: color(colors.lower, d.colors.lower),
        island: color(colors.island, d.colors.island),
      },
      paint: pick(r.paint, ids(config.paintFinishes), d.paint) as KitchenState["paint"],
      worktop: pick(r.worktop, ids(config.worktops), d.worktop),
      backsplash: pick(r.backsplash, ids(config.backsplashes), d.backsplash),
      handle: pick(r.handle, ids(config.handleTypes), d.handle) as KitchenState["handle"],
      handleColor: pick(r.handleColor, ids(config.handleColors), d.handleColor),
      fridge: pick(r.fridge, ids(config.fridges), d.fridge) as KitchenState["fridge"],
      fridgePosition: pick(r.fridgePosition, ids(config.fridgePositions), d.fridgePosition) as KitchenState["fridgePosition"],
      led: pick(r.led, ids(config.leds), d.led),
      pendant: pick(r.pendant, ids(config.pendants), d.pendant),
      pendantShape: pick(r.pendantShape, ids(config.pendantShapes), d.pendantShape) as KitchenState["pendantShape"],
      spots: bool(r.spots, d.spots),
      night: bool(r.night, d.night),
      seating: pick(r.seating, ids(config.seatings), d.seating) as KitchenState["seating"],
      table: pick(r.table, ids(config.tableShapes), d.table) as KitchenState["table"],
      plants: bool(r.plants, d.plants),
      props: bool(r.props, d.props),
      wallPaint: pick(r.wallPaint, ids(config.wallPaints), d.wallPaint),
      floor: pick(r.floor, ids(config.floors), d.floor),
      ...(config.islandTops ? { islandTop: pick(r.islandTop, ids(config.islandTops), d.islandTop ?? "standard") as KitchenState["islandTop"] } : {}),
      ...(config.shelfColors ? { shelf: pick(r.shelf, ids(config.shelfColors), undefined as string | undefined) } : {}),
      cabinets: sanitizeCabinets(r.cabinets),
      ...(config.realMeasurements ? { room: sanitizeRoom(r.room) ?? defaultRoom() } : {}),
    },
    config,
  );
}

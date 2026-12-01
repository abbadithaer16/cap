import { colorName, findColor } from "./defaults";
import { TABLE_CHAIRS, islandSlot } from "./fit";
import type { ColorTarget, ConfiguratorText, Dimensions, KitchenConfiguratorConfig, KitchenState, WhatsAppTarget } from "./types";

const WALL_COUNT = { I: 1, L: 2, U: 3 } as const;

/** 360 -> "3.6", 400 -> "4" */
export function formatMeters(cm: number) {
  return String(Number((cm / 100).toFixed(2)));
}

const label = <T extends { id: string; label: string }>(list: T[], id: string) => list.find((o) => o.id === id)?.label ?? id;

/** One chosen option: [what, value], e.g. ["Worktop", "White marble"]. */
export type SummaryItem = [string, string];

/**
 * Every choice in the design, in the order of the steps. `state` must be
 * the effective design (island and fridge only when they actually fit).
 */
export function summarize(state: KitchenState, config: KitchenConfiguratorConfig, text: ConfiguratorText, dims: Dimensions): SummaryItem[] {
  const t = text.message;
  const yesNo = (v: boolean) => (v ? text.yes : text.no);
  const list = (parts: string[]) => (parts.length ? parts.join(text.separator) : t.none);
  const items: SummaryItem[] = [];

  // Step 1: layout and walls
  const walls = state.walls.slice(0, WALL_COUNT[state.layout]).map(formatMeters).join(" + ");
  items.push([t.layout, label(config.layouts, state.layout)]);
  items.push([t.walls, `${walls} ${text.meters}`]);
  items.push([t.island, yesNo(state.island)]);

  // Step 2-3: door and colours (one name when they all match)
  items.push([t.door, label(config.doorStyles, state.door)]);
  const targets: ColorTarget[] = state.island ? ["upper", "lower", "island"] : ["upper", "lower"];
  const refs = targets.map((k) => state.colors[k]);
  const painted = refs.some((r) => findColor(config, r).kind === "paint");
  const finish = painted ? ` (${label(config.paintFinishes, state.paint)})` : "";
  const names: Record<ColorTarget, string> = { upper: t.upper, lower: t.lower, island: t.islandColor };
  if (refs.every((r) => r === refs[0])) {
    items.push([t.color, `${colorName(config, refs[0], text)}${finish}`]);
  } else {
    items.push([t.colors, `${list(targets.map((k) => `${names[k]} ${colorName(config, state.colors[k], text)}`))}${finish}`]);
  }

  // Step 4: worktop and backsplash
  items.push([t.worktop, label(config.worktops, state.worktop)]);
  items.push([t.backsplash, label(config.backsplashes, state.backsplash)]);

  // Step 5: handles
  items.push([
    t.handles,
    state.handle === "gola"
      ? label(config.handleTypes, "gola")
      : `${label(config.handleTypes, state.handle)} (${label(config.handleColors, state.handleColor)})`,
  ]);

  // Step 6: extras
  const island = state.island ? islandSlot(state, dims) : null;
  items.push([
    t.fridge,
    state.fridge === "none" ? t.none : `${label(config.fridges, state.fridge)} (${label(config.fridgePositions, state.fridgePosition)})`,
  ]);
  const light: string[] = [];
  if (state.led !== "none") light.push(`${t.led} ${label(config.leds, state.led)}`);
  if (island && state.pendant !== "none") {
    light.push(`${island.pendants} ${t.pendants} ${label(config.pendants, state.pendant)} (${label(config.pendantShapes, state.pendantShape)})`);
  }
  if (state.spots) light.push(t.spots);
  items.push([t.lighting, list(light)]);
  items.push([t.night, yesNo(state.night)]);

  let seating: string = t.none;
  const style = label(config.seatings, state.seating);
  if (state.seating !== "none") {
    seating = island
      ? `${island.stools} ${t.stools} (${style})`
      : `${t.table} ${label(config.tableShapes, state.table)} + ${TABLE_CHAIRS[state.table]} ${t.chairs} (${style})`;
  }
  items.push([t.seating, seating]);
  items.push([t.plants, yesNo(state.plants)]);
  items.push([t.props, yesNo(state.props)]);
  items.push([t.wallPaint, label(config.wallPaints, state.wallPaint)]);
  items.push([t.floor, label(config.floors, state.floor)]);
  return items;
}

/** What the visitor adds in the send window (all optional). */
export interface SendDetails {
  ref?: string;
  name?: string;
  area?: string;
  visit?: boolean;
}

/** A reference like "AK-4821" so the business can quote the design back. */
export function makeReference(prefix = "REF") {
  return `${prefix}-${1000 + Math.floor(Math.random() * 9000)}`;
}

/**
 * WhatsApp message: the reference first, the brand's opening lines, the
 * visitor's details, then a bold title and one choice per line.
 */
export function buildMessage(
  state: KitchenState,
  config: KitchenConfiguratorConfig,
  text: ConfiguratorText,
  whatsapp: WhatsAppTarget,
  dims: Dimensions,
  details: SendDetails = {},
) {
  const t = text.message;
  const head = details.ref ? [`*${t.ref}: ${details.ref}*`] : [];
  const about: string[] = [];
  if (details.name?.trim()) about.push(`${t.name}: ${details.name.trim()}`);
  if (details.area?.trim()) about.push(`${t.area}: ${details.area.trim()}`);
  if (details.visit) about.push(`${t.visit}: ${t.visitYes}`);
  const lines = summarize(state, config, text, dims).map(([k, v]) => `• ${k}: ${v}`);
  return [...head, whatsapp.intro, ...(about.length ? ["", ...about] : []), "", `*${t.title}*`, ...lines].join("\n");
}

export function whatsappUrl(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

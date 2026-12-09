import { colorName, findColor } from "./defaults";
import { TABLE_CHAIRS, islandSlot } from "./fit";
import { DEFAULT_SINK, hasOpenShelves, islandUnits, runDefs, runUnits } from "./layout";
import { WALLS_OF, WINDOW_DEFAULT, fromCorner, islandSize, roomGap, wallFrames } from "./room";
import type { ColorTarget, ConfiguratorText, Dimensions, KitchenConfiguratorConfig, KitchenState, Unit, WhatsAppTarget } from "./types";

const fillIn = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** Name of a wall run in the message: "Main wall", or "Wall A" in a measured room. */
export function runName(state: KitchenState, text: ConfiguratorText, index: number) {
  return state.room ? fillIn(text.measure.wall, { w: text.measure.wallNames[index] ?? "" }) : (text.wallLabels[index] ?? text.wallLabels[0]);
}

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

  // Step 1: layout and walls (measured rooms: the shape and each wall in cm)
  if (state.room) {
    const m = text.measure;
    items.push([t.layout, m.shapes[state.layout].label]);
    items.push([t.walls, wallFrames(state).map((f) => `${m.wallNames[f.index]} ${Math.round(f.length)}`).join(" · ") + ` ${m.cm}`]);
  } else {
    const walls = state.walls.slice(0, WALLS_OF[state.layout]).map(formatMeters).join(" + ");
    items.push([t.layout, label(config.layouts, state.layout)]);
    items.push([t.walls, `${walls} ${text.meters}`]);
  }
  const thickTop = state.island && state.islandTop && state.islandTop !== "standard" && config.islandTops;
  items.push([t.island, thickTop ? `${text.yes} (${label(config.islandTops!, state.islandTop!)})` : yesNo(state.island)]);

  // Step 2-3: door and colours (one name when they all match)
  items.push([t.door, label(config.doorStyles, state.door)]);
  const targets: ColorTarget[] = state.island ? ["upper", "lower", "island"] : ["upper", "lower"];
  const refs = targets.map((k) => state.colors[k]);
  // Colours with a finish of their own ("White gloss") already say it in their name.
  const painted = refs.some((r) => {
    const c = findColor(config, r);
    return c.kind === "paint" && !c.finish;
  });
  const finish = painted ? ` (${label(config.paintFinishes, state.paint)})` : "";
  const names: Record<ColorTarget, string> = { upper: t.upper, lower: t.lower, island: t.islandColor };
  if (refs.every((r) => r === refs[0])) {
    items.push([t.color, `${colorName(config, refs[0], text)}${finish}`]);
  } else {
    items.push([t.colors, `${list(targets.map((k) => `${names[k]} ${colorName(config, state.colors[k], text)}`))}${finish}`]);
  }
  // Shelf colour only when the design has open shelves to show it.
  const shelf = state.shelf ? config.shelfColors?.find((c) => c.id === state.shelf) : undefined;
  if (shelf && hasOpenShelves(state, dims)) items.push([t.shelves, shelf.label]);

  // Step 4: worktop and backsplash
  items.push([t.worktop, label(config.worktops, state.worktop)]);
  items.push([t.backsplash, label(config.backsplashes, state.backsplash)]);

  // Step 5: handles
  // Hidden handles have no colour, unless aluminium frame doors use it. A single
  // handle colour is part of the handle's name.
  const noColor = ((state.handle === "gola" || state.handle === "push") && state.door !== "frame") || config.handleColors.length < 2;
  items.push([
    t.handles,
    noColor
      ? label(config.handleTypes, state.handle)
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
  /** Name of the brand kitchen whose style was applied. */
  style?: string;
  /** Link that opens this exact design. */
  link?: string;
  /** A photo of the kitchen will follow in the chat. */
  photo?: boolean;
}

/**
 * The measured room in the message: shape, every wall, the ceiling, the
 * island, each window and door, and the water / gas / fridge points.
 */
export function measureLines(state: KitchenState, text: ConfiguratorText): string[] {
  const room = state.room;
  if (!room) return [];
  const m = text.measure;
  const t = m.msg;
  const cm = m.cm;
  const from = fromCorner(state.layout) ? t.fromCorner : t.fromStart;
  const wall = (w: number) => m.wallNames[w] ?? "";
  const lines: string[] = [`*${t.title}*`];
  if (room.unknown) lines.push(`• ${t.approx}`);
  lines.push(`• ${t.shape}: ${m.shapes[state.layout].label}${state.island ? ` + ${m.withIsland}` : ""}`);
  lines.push(`• ${t.walls}: ${wallFrames(state).map((f) => `${fillIn(m.wall, { w: wall(f.index) })} ${Math.round(f.length)} ${cm}`).join(" · ")}`);
  if (state.layout === "P") lines.push(`• ${t.gap}: ${roomGap(state)} ${cm}`);
  lines.push(`• ${t.ceiling}: ${room.ceiling} ${cm}`);
  if (state.island) {
    const [l, w] = islandSize(state);
    lines.push(`• ${t.island}: ${l} × ${w} ${cm}`);
  }
  const count = WALLS_OF[state.layout];
  const openings = room.openings.filter((o) => o.wall < count);
  for (const kind of ["window", "door"] as const) {
    const list = openings.filter((o) => o.kind === kind);
    list.forEach((o, i) => {
      const name = list.length > 1 ? `${m[kind]} ${i + 1}` : m[kind];
      let line = fillIn(t.opening, { name, w: wall(o.wall), at: o.at, width: o.width, from });
      if (kind === "window") line += fillIn(t.windowExtra, { sill: o.sill ?? WINDOW_DEFAULT.sill, height: o.height ?? WINDOW_DEFAULT.height });
      lines.push(`• ${line}`);
    });
  }
  if (!openings.length && !room.unknown) lines.push(`• ${t.noOpenings}`);
  for (const key of ["water", "gas", "fridge"] as const) {
    const p = room[key];
    if (p && p.wall < count) lines.push(`• ${fillIn(t.point, { name: m[key], w: wall(p.wall), at: p.at, from })}`);
  }
  return lines;
}

/** A reference like "AK-4821" so the business can quote the design back. */
export function makeReference(prefix = "REF") {
  return `${prefix}-${1000 + Math.floor(Math.random() * 9000)}`;
}

/**
 * Cabinet lines for the message: each wall's base, wall and tall cabinets in
 * order ("60 door | 60 drawers ×3 + Gas 60 | …"), then the island, then
 * totals of glass cabinets, appliances and accessories. Empty without a planner.
 */
export function plannerLines(state: KitchenState, config: KitchenConfiguratorConfig, text: ConfiguratorText, dims: Dimensions): string[] {
  const p = config.planner;
  if (!p) return [];
  const t = text.planner.msg;
  const sep = text.separator;
  const lbl = <T extends { id: string; label: string }>(list: T[], id: string | null | undefined) => (id ? (list.find((o) => o.id === id)?.label ?? id) : "");
  const w = (u: Unit) => String(Math.round(u.w));
  const counts = { glass: new Map<string, number>(), appliances: new Map<string, number>(), accessories: new Map<string, number>() };
  // Totals start with a capital ("Oven ×2"); no effect on Arabic.
  const add = (map: Map<string, number>, key: string) => {
    const k = key.charAt(0).toUpperCase() + key.slice(1);
    map.set(k, (map.get(k) ?? 0) + 1);
  };
  /** Accessory name, counted ("Bottle pull-out 20"); empty when there is none. */
  const accessory = (u: Unit) => {
    if (!u.accessory) return "";
    const name = lbl(p.accessories, u.accessory);
    const full = u.accessory === "bottle" || u.accessory === "spice" ? `${name} ${w(u)}` : name;
    add(counts.accessories, full);
    return full;
  };
  const acc = (u: Unit) => (u.accessory ? ` + ${accessory(u)}` : "");
  const hob = (u: Unit) => {
    if (!u.hob) return "";
    add(counts.appliances, lbl(p.hobs, u.hob));
    if (u.hood !== "island") return ` + ${lbl(p.hobs, u.hob)}`;
    add(counts.appliances, lbl(p.hoods, "island"));
    return ` + ${lbl(p.hobs, u.hob)} + ${lbl(p.hoods, "island")}`;
  };

  const base = (u: Unit): string => {
    const drawers = { drawer2: 2, drawer3: 3, drawer4: 4 }[u.kind as "drawer2"];
    if (drawers) return `${w(u)} ${t.drawers.replace("{n}", String(drawers))}${hob(u)}${acc(u)}`;
    if (u.kind === "sink") {
      const s = u.sink ?? DEFAULT_SINK;
      return `${w(u)} ${t.sink} (${lbl(p.sinks, s.size)}${sep}${lbl(p.sinkMaterials, s.material)}${sep}${t.tap.replace("{c}", lbl(p.taps, s.tap))})${acc(u)}`;
    }
    if (u.kind === "appliance") {
      const a = u.appliance ?? "oven";
      const name = { oven: t.oven, cooker: t.cooker, dishwasher: t.dishwasher, microwave: t.microwave }[a];
      add(counts.appliances, a === "cooker" ? lbl(p.appliances, "cooker") : name);
      return `${w(u)} ${name}${hob(u)}`;
    }
    const name = u.kind === "door2" ? t.door2 : u.kind === "open" ? t.open : t.door;
    return `${w(u)} ${name}${hob(u)}${acc(u)}`;
  };
  const wall = (u: Unit): string => {
    if (u.kind === "glass") {
      const g = u.glass ?? { type: "clear", frame: "black", led: false };
      const spec = `${lbl(p.glass, g.type)}${sep}${t.frame.replace("{c}", lbl(p.frames, g.frame))}${g.led ? `${sep}LED` : ""}`;
      add(counts.glass, spec);
      return `${w(u)} ${t.glass}${acc(u)}`;
    }
    if (u.kind === "appliance") {
      // Chimney hoods are named in full ("Chimney hood 90"); a hidden one reads "hood (hidden in a cabinet)".
      const chimney = u.hood === "chimney60" || u.hood === "chimney90";
      const hood = chimney ? lbl(p.hoods, u.hood) : `${t.hood} (${lbl(p.hoods, u.hood ?? "hidden")})`;
      add(counts.appliances, hood);
      return `${w(u)} ${hood}`;
    }
    const name = u.kind === "door2" ? t.door2 : u.kind === "open" ? t.open : u.kind === "lift" ? t.lift : t.door;
    return `${w(u)} ${name}${acc(u)}`;
  };
  const real = (list: Unit[]) => list.filter((u) => u.kind !== "filler");

  const lines: string[] = [`*${t.cabinets}*`];
  runDefs(state, dims).forEach((run, i) => {
    const units = runUnits(state, run, dims);
    const name = runName(state, text, run.wallIndex ?? i);
    const extras = state.cabinets?.[run.key];
    // A corner is listed only when it holds something ("Magic corner").
    const corner = (has: boolean | undefined, u?: Unit) => (has && u?.accessory ? [accessory(u)] : []);
    const b = [...corner(run.cornerStart, extras?.cornerStart), ...real(units.base).map(base), ...corner(run.cornerEnd, extras?.cornerEnd)];
    if (b.length) lines.push(`${name} · ${t.base}: ${b.join(" | ")}`);
    const wl = real(units.wall).map(wall);
    if (wl.length) lines.push(`${name} · ${t.wall}: ${wl.join(" | ")}`);
    if (run.tall) {
      const tall = extras?.tall;
      if (tall?.kind === "ovenTower") {
        add(counts.appliances, t.oven);
        add(counts.appliances, t.microwave);
      }
      let what = tall?.kind === "ovenTower" ? t.tower : t.pantry;
      if (tall?.kind === "glass") {
        const g = tall.glass ?? { type: "smoked", frame: "black", led: true };
        const spec = `${lbl(p.glass, g.type)}${sep}${t.frame.replace("{c}", lbl(p.frames, g.frame))}${g.led ? `${sep}LED` : ""}`;
        add(counts.glass, `${t.tallGlass} (${spec})`);
        what = t.tallGlass;
      }
      lines.push(`${name} · ${t.tall}: ${Math.round(run.tall[1] - run.tall[0])} ${what}${tall ? acc(tall) : ""}`);
    }
    if (run.fridge) add(counts.appliances, `${t.fridge} (${lbl(p.fridges, run.fridge.kind === "integrated" ? "integrated" : "freestanding")})`);
  });
  if (state.island && islandSlot(state, dims)) {
    const isl = islandUnits(state, dims);
    lines.push(`${text.planner.islandName}: ${isl.map(base).join(" | ")}`);
  }
  const total = (map: Map<string, number>) => [...map].map(([k, n]) => `${k} ×${n}`).join(" · ");
  if (counts.glass.size) lines.push(`*${t.glassTitle}:* ${[...counts.glass].map(([k, n]) => `${n} × ${k}`).join(" · ")}`);
  if (counts.appliances.size) lines.push(`*${t.appliances}:* ${total(counts.appliances)}`);
  if (counts.accessories.size) lines.push(`*${t.accessories}:* ${total(counts.accessories)}`);
  return lines;
}

/**
 * WhatsApp message: the reference first, the brand's opening lines, the
 * visitor's details, the look (two or three choices per line), then the
 * cabinets wall by wall and the totals.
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
  // With the planner, the fridge is listed with the appliances and night mode is just a view.
  // A measured room has its own section for the shape and walls.
  const skip = new Set(config.planner ? [t.fridge, t.night] : [t.night]);
  if (state.room) {
    skip.add(t.layout);
    skip.add(t.walls);
  }
  const items = summarize(state, config, text, dims).filter(([k]) => !skip.has(k));
  const look: string[] = [];
  for (let i = 0; i < items.length; i += 2) {
    look.push(`• ${items.slice(i, i + 2).map(([k, v]) => `${k}: ${v}`).join(" · ")}`);
  }
  if (details.style) look.unshift(`• ${text.measure.msg.style}: ${details.style}`);
  const cabinets = plannerLines(state, config, text, dims);
  const measure = measureLines(state, text);
  return [
    ...head,
    whatsapp.intro,
    ...(about.length ? ["", ...about] : []),
    ...(measure.length ? ["", ...measure] : []),
    "",
    `*${t.title}*`,
    ...look,
    ...(cabinets.length ? ["", ...cabinets] : []),
    ...(details.photo ? ["", text.measure.msg.photo] : []),
    ...(details.link ? ["", `${text.measure.msg.link}: ${details.link}`] : []),
  ].join("\n");
}

export function whatsappUrl(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

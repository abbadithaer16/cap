/**
 * Top view of a measured kitchen as an SVG string: the walls (A, B, C with
 * their lengths), windows and doors, the cabinets that fill them, the sink,
 * hob, fridge, island and the fixed points. The measurements step shows it
 * (tap a wall to pick it: `data-wall` on the wall lines) and the send window
 * turns it into a picture to share.
 */
import { islandSlot } from "./fit";
import { placeZone, runDefs, runUnits } from "./layout";
import { openingRange, toU, wallFrames } from "./room";
import type { Dimensions, KitchenState } from "./types";

export interface SketchStyle {
  /** Selected wall (drawn in the accent colour, with its zero corner marked). */
  selected?: number;
  accent: string;
  ink: string;
  wallNames: [string, string, string];
  cm: string;
  /** Letters drawn on the water and gas points. */
  pointLetters: { water: string; gas: string };
  /** Title line at the top (the shared picture). */
  title?: string;
  font?: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (n: number) => String(Math.round(n * 10) / 10);

/** Run (or wall) frame point (u along, v into the room) in room x / z. */
function at(frame: { angle: number; x: number; z: number }, u: number, v: number): [number, number] {
  const c = Math.cos(frame.angle);
  const s = Math.sin(frame.angle);
  return [frame.x + u * c + v * s, frame.z - u * s + v * c];
}

function poly(frame: { angle: number; x: number; z: number }, u0: number, u1: number, v0: number, v1: number) {
  return [at(frame, u0, v0), at(frame, u1, v0), at(frame, u1, v1), at(frame, u0, v1)];
}

export function sketchSvg(state: KitchenState, dims: Dimensions, style: SketchStyle): { svg: string; width: number; height: number } {
  const D = dims.baseDepth;
  const frames = wallFrames(state);
  const runs = runDefs(state, dims);
  const room = state.room;
  const pts: [number, number][] = [];
  const parts: string[] = [];
  const size = Math.max(...frames.map((f) => f.length), 250);
  const font = style.font ?? "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif";
  const fs = Math.round(size / 15);
  const ink = style.ink;
  const light = "#f6f4f0";

  const polygon = (p: [number, number][], attrs: string) => {
    pts.push(...p);
    parts.push(`<polygon points="${p.map(([x, z]) => `${f1(x)},${f1(z)}`).join(" ")}" ${attrs}/>`);
  };
  const text = (x: number, z: number, s: string, attrs = "") => {
    pts.push([x - s.length * fs * 0.3, z - fs], [x + s.length * fs * 0.3, z + fs * 0.4]);
    parts.push(`<text x="${f1(x)}" y="${f1(z)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" ${attrs}>${esc(s)}</text>`);
  };

  // Floor.
  const [A, B] = state.walls;
  const extentX = Math.max(...frames.map((f) => Math.max(at(f, 0, 0)[0], at(f, f.length, 0)[0])), A);
  const extentZ = Math.max(...frames.map((f) => Math.max(at(f, 0, 0)[1], at(f, f.length, 0)[1])), D + 160);
  polygon(
    [
      [0, 0],
      [extentX, 0],
      [extentX, extentZ],
      [0, extentZ],
    ],
    `fill="${light}"`,
  );

  // Cabinets: each base unit, the corners, the fridge or tall unit, the sink and hob.
  const cab = `fill="#e4ded3" stroke="#a79e90" stroke-width="${f1(size / 260)}"`;
  for (const run of runs) {
    const units = runUnits(state, run, dims);
    if (run.cornerStart) polygon(poly(run, run.base[0], run.base[0] + D, 0, D), cab);
    if (run.cornerEnd) polygon(poly(run, run.base[1] - D, run.base[1], 0, D), cab);
    for (const p of placeZone(units.base, run, "base", dims)) {
      if (p.index < 0 || p.unit.id === "_end") continue;
      polygon(poly(run, p.u0, p.u1, 0, D), p.unit.kind === "filler" ? `fill="#efebe4" stroke="#c9c1b4" stroke-width="${f1(size / 400)}"` : cab);
      const cu = (p.u0 + p.u1) / 2;
      if (p.unit.kind === "sink") polygon(poly(run, cu - 20, cu + 20, 12, 48), `fill="#ffffff" stroke="#7d8a96" stroke-width="${f1(size / 200)}"`);
      if (p.unit.hob) {
        for (const [du, dv] of [[-12, 18], [12, 18], [-12, 40], [12, 40]]) {
          const [x, z] = at(run, cu + du, dv);
          parts.push(`<circle cx="${f1(x)}" cy="${f1(z)}" r="${f1(6)}" fill="none" stroke="${ink}" stroke-width="${f1(size / 260)}"/>`);
        }
      }
    }
    const big = (slot: [number, number], cross: boolean) => {
      const p = poly(run, slot[0], slot[1], 0, D + 2);
      polygon(p, `fill="#d5dde3" stroke="#6f7d89" stroke-width="${f1(size / 220)}"`);
      if (cross) parts.push(`<path d="M${f1(p[0][0])},${f1(p[0][1])}L${f1(p[2][0])},${f1(p[2][1])}M${f1(p[1][0])},${f1(p[1][1])}L${f1(p[3][0])},${f1(p[3][1])}" stroke="#6f7d89" stroke-width="${f1(size / 300)}"/>`);
    };
    if (run.fridge) big(run.fridge.slot, true);
    if (run.tall) big(run.tall, false);
  }
  const island = state.island ? islandSlot(state, dims) : null;
  if (island) {
    polygon(
      [
        [island.x0, island.z0],
        [island.x0 + island.length, island.z0],
        [island.x0 + island.length, island.z0 + island.depth],
        [island.x0, island.z0 + island.depth],
      ],
      cab,
    );
  }

  // Walls, their openings and labels.
  const wallW = Math.max(8, size / 40);
  for (const f of frames) {
    const sel = style.selected === f.index;
    const color = sel ? style.accent : ink;
    const [x0, z0] = at(f, 0, -wallW / 2);
    const [x1, z1] = at(f, f.length, -wallW / 2);
    pts.push([x0, z0], [x1, z1]);
    parts.push(`<line x1="${f1(x0)}" y1="${f1(z0)}" x2="${f1(x1)}" y2="${f1(z1)}" stroke="${color}" stroke-width="${f1(wallW)}" stroke-linecap="square"/>`);
    for (const o of room?.openings ?? []) {
      const r = o.wall === f.index ? openingRange(o, f) : null;
      if (!r) continue;
      const u0 = Math.min(toU(f, r[0]), toU(f, r[1]));
      const u1 = Math.max(toU(f, r[0]), toU(f, r[1]));
      const gap = poly(f, u0, u1, -wallW - 1, 1);
      polygon(gap, `fill="${light}"`);
      if (o.kind === "window") {
        for (const v of [-wallW * 0.8, -wallW * 0.2]) {
          const [ax, az] = at(f, u0, v);
          const [bx, bz] = at(f, u1, v);
          parts.push(`<line x1="${f1(ax)}" y1="${f1(az)}" x2="${f1(bx)}" y2="${f1(bz)}" stroke="#4a90c2" stroke-width="${f1(size / 220)}"/>`);
        }
      } else {
        // Door leaf and its swing into the room.
        const w = u1 - u0;
        const arc: [number, number][] = [];
        for (let k = 0; k <= 12; k++) {
          const a = (k / 12) * (Math.PI / 2);
          arc.push(at(f, u0 + w * Math.sin(a), w * Math.cos(a)));
        }
        const [hx, hz] = at(f, u0, 0);
        const [lx, lz] = arc[0];
        pts.push(...arc);
        parts.push(`<line x1="${f1(hx)}" y1="${f1(hz)}" x2="${f1(lx)}" y2="${f1(lz)}" stroke="${ink}" stroke-width="${f1(size / 200)}"/>`);
        parts.push(`<polyline points="${arc.map(([x, z]) => `${f1(x)},${f1(z)}`).join(" ")}" fill="none" stroke="${ink}" stroke-width="${f1(size / 400)}" stroke-dasharray="${f1(size / 100)} ${f1(size / 150)}"/>`);
      }
    }
    // Label outside the wall: letter and length (beside a side wall, clear of it).
    const label = `${style.wallNames[f.index]} · ${Math.round(f.length)} ${style.cm}`;
    const side = Math.abs(Math.sin(f.angle)) > 0.5;
    const [lx, lz] = at(f, f.length / 2, -wallW - (side ? label.length * fs * 0.3 + fs * 0.4 : fs * 0.95));
    text(lx, lz, label, `fill="${color}" font-weight="700"`);
    // The selected wall's zero: where its distances start.
    if (sel) {
      const [cx, cz] = at(f, toU(f, 0), -wallW / 2);
      parts.push(`<circle cx="${f1(cx)}" cy="${f1(cz)}" r="${f1(wallW * 0.9)}" fill="${style.accent}" stroke="#ffffff" stroke-width="${f1(wallW * 0.25)}"/>`);
      const [tx, tz] = at(f, toU(f, 0) + (f.reversed ? -1 : 1) * fs * 0.9, fs * 0.9);
      text(tx, tz, "0", `fill="${style.accent}" font-weight="700"`);
    }
    // Generous invisible tap target over the wall.
    parts.push(
      `<line data-wall="${f.index}" x1="${f1(x0)}" y1="${f1(z0)}" x2="${f1(x1)}" y2="${f1(z1)}" stroke="transparent" stroke-width="${f1(Math.max(wallW * 5, size / 8))}" style="cursor:pointer"/>`,
    );
  }

  // Water and gas points.
  const point = (p: { wall: number; at: number } | undefined, letter: string, fill: string) => {
    const f = p && frames[p.wall];
    if (!p || !f) return;
    // In front of the cabinets, so the sink and hob stay visible.
    const [x, z] = at(f, toU(f, p.at), D + fs * 0.9);
    parts.push(`<circle cx="${f1(x)}" cy="${f1(z)}" r="${f1(fs * 0.75)}" fill="${fill}" stroke="#ffffff" stroke-width="${f1(fs * 0.12)}"/>`);
    parts.push(`<text x="${f1(x)}" y="${f1(z)}" text-anchor="middle" dominant-baseline="central" font-size="${f1(fs * 0.8)}" fill="#ffffff" font-weight="700">${esc(letter)}</text>`);
  };
  point(room?.water, style.pointLetters.water, "#2f7fc1");
  point(room?.gas, style.pointLetters.gas, "#d9622b");

  // Frame everything with a margin (and room for the title).
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const pad = fs * 1.2;
  const titleH = style.title ? fs * 2.6 : 0;
  const minX = Math.min(...xs) - pad;
  const minZ = Math.min(...zs) - pad - titleH;
  const width = Math.max(...xs) + pad - minX;
  const height = Math.max(...zs) + pad - minZ;
  const title = style.title
    ? `<text x="${f1(minX + width / 2)}" y="${f1(minZ + fs * 1.4)}" text-anchor="middle" dominant-baseline="middle" font-size="${f1(fs * 1.15)}" font-weight="700" fill="${ink}">${esc(style.title)}</text>`
    : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f1(minX)} ${f1(minZ)} ${f1(width)} ${f1(height)}" font-family="${esc(font)}">` +
    (style.title ? `<rect x="${f1(minX)}" y="${f1(minZ)}" width="${f1(width)}" height="${f1(height)}" fill="#ffffff"/>` : "") +
    title +
    parts.join("") +
    `</svg>`;
  return { svg, width, height };
}

/** The sketch as a PNG file (for sharing), `px` wide. */
export async function sketchPng(svg: string, width: number, height: number, px = 1200): Promise<Blob | null> {
  const scale = px / width;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("sketch"));
      img.src = url;
    });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

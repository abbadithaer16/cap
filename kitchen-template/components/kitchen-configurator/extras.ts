/**
 * Low-poly procedural geometry for the "lived-in" extras: bar stools,
 * dining table and chairs, pendant lamps, ceiling spots, plants and the
 * small props on the worktop. All sizes in centimetres.
 *
 * Repeated items (stools, chairs, pendants, spots, leaves, light pools) are
 * drawn with InstancedMesh; the one-off props and pots are merged into two
 * vertex-coloured meshes. Nothing here loads a file.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { KitchenAnchors, Placement } from "./plan";

const Y = new Vector3(0, 1, 0);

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

function merge(list: BufferGeometry[]) {
  const g = mergeGeometries(list, false)!;
  for (const p of list) p.dispose();
  g.clearGroups();
  g.computeBoundingSphere();
  return g;
}

/** Cylinder from p0 to p1. */
function rod(p0: Vector3, p1: Vector3, r: number, segments = 8) {
  const d = new Vector3().subVectors(p1, p0);
  const g = new CylinderGeometry(r, r, d.length(), segments);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(Y, d.clone().normalize()));
  g.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2);
  return g;
}

export const placeMatrix = (p: Placement, scale = 1) =>
  new Matrix4().makeRotationY(p.rotY).scale(new Vector3(scale, scale, scale)).setPosition(p.x, p.y, p.z);

/* ---------------------------------------------------------------- */
/* Seating                                                           */
/* ---------------------------------------------------------------- */

/** Counter stool, seat at 67 cm. Origin on the floor at the stool's centre. */
export function stoolGeometry() {
  const seat = new CylinderGeometry(17, 16, 4.5, 28);
  seat.translate(0, 67, 0);
  const legs: BufferGeometry[] = [];
  for (const [sx, sz] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    legs.push(rod(new Vector3(13 * sx, 0, 13 * sz), new Vector3(9 * sx, 65, 9 * sz), 1.3));
  }
  const ring = new TorusGeometry(12.2, 0.7, 6, 28);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 26, 0);
  legs.push(ring);
  return { seat, frame: merge(legs) };
}

/** Dining chair facing +z, seat at 46 cm. */
export function chairGeometry() {
  const seatTop = new BoxGeometry(42, 4, 42);
  seatTop.translate(0, 46, 0);
  const back = new BoxGeometry(42, 34, 2.5);
  back.rotateX(-0.12);
  back.translate(0, 66, -20);
  const legs: BufferGeometry[] = [];
  for (const [x, z] of [
    [18, 18],
    [-18, 18],
    [18, -18],
    [-18, -18],
  ]) {
    const leg = new BoxGeometry(3, 44, 3);
    leg.translate(x, 22, z);
    legs.push(leg);
  }
  return { seat: merge([seatTop, back]), frame: merge(legs) };
}

/** Dining table, top at 76 cm. */
export function tableGeometry(shape: "round" | "rect") {
  if (shape === "round") {
    const top = new CylinderGeometry(52, 52, 4, 40);
    top.translate(0, 74, 0);
    const post = new CylinderGeometry(5, 6, 70, 16);
    post.translate(0, 37, 0);
    const base = new CylinderGeometry(24, 26, 2.5, 32);
    base.translate(0, 1.25, 0);
    return { top, frame: merge([post, base]) };
  }
  const top = new BoxGeometry(140, 4, 82);
  top.translate(0, 74, 0);
  const legs: BufferGeometry[] = [];
  for (const [x, z] of [
    [62, 33],
    [-62, 33],
    [62, -33],
    [-62, -33],
  ]) {
    const leg = new BoxGeometry(4, 72, 4);
    leg.translate(x, 36, z);
    legs.push(leg);
  }
  return { top, frame: merge(legs) };
}

/* ---------------------------------------------------------------- */
/* Lights                                                            */
/* ---------------------------------------------------------------- */

/** Pendant shade with its rim at y = 0 (dome or cylinder) and the glowing opening. */
export function pendantGeometry(shape: "dome" | "cylinder") {
  if (shape === "dome") {
    const shade = new SphereGeometry(18, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    shade.scale(1, 0.85, 1);
    const glow = new CircleGeometry(16.5, 28);
    glow.rotateX(Math.PI / 2);
    glow.translate(0, 1.5, 0);
    const bulb = new SphereGeometry(3.6, 12, 8);
    bulb.translate(0, 5, 0);
    return { shade, glow: merge([glow, bulb]), height: 15.3 };
  }
  const tube = new CylinderGeometry(11, 11, 26, 28, 1, true);
  tube.translate(0, 13, 0);
  const cap = new CircleGeometry(11, 28);
  cap.rotateX(-Math.PI / 2);
  cap.translate(0, 26, 0);
  const glow = new CircleGeometry(10.2, 28);
  glow.rotateX(Math.PI / 2);
  glow.translate(0, 2, 0);
  const bulb = new SphereGeometry(3.4, 12, 8);
  bulb.translate(0, 6, 0);
  return { shade: merge([tube, cap]), glow: merge([glow, bulb]), height: 26 };
}

/** Unit-length cord along +y, scaled per instance. */
export function cordGeometry() {
  const g = new CylinderGeometry(0.35, 0.35, 1, 6);
  g.translate(0, 0.5, 0);
  return g;
}

/** Recessed spot: a glowing disc facing down with a thin trim. */
export function spotGeometry() {
  const disc = new CircleGeometry(4.5, 20);
  disc.rotateX(Math.PI / 2);
  return disc;
}

/** Unit square lying flat (facing +y), scaled per instance: light pools. */
export function poolGeometry() {
  const g = new PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  return g;
}

/* ---------------------------------------------------------------- */
/* Plants                                                            */
/* ---------------------------------------------------------------- */

/** A leaf 1 unit long along +y, slightly folded along the midrib. */
export function leafGeometry() {
  const seg = 6;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const w = 0.21 * Math.pow(Math.sin(Math.PI * t), 0.8);
    const bend = 0.12 * t * t;
    pos.push(0, t, bend); // midrib
    pos.push(-w, t, bend + w * 0.35);
    pos.push(w, t, bend + w * 0.35);
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export interface Leaves {
  matrices: Matrix4[];
  colors: Color[];
}

const GREENS = ["#3f6b3a", "#4f7d43", "#5d8a4c", "#36603a", "#6b9654"];

function addLeaf(out: Leaves, pos: Vector3, dir: Vector3, twist: number, size: number, color: string) {
  const q = new Quaternion().setFromUnitVectors(Y, dir.clone().normalize());
  q.multiply(new Quaternion().setFromAxisAngle(Y, twist));
  out.matrices.push(new Matrix4().compose(pos, q, new Vector3(size, size, size)));
  out.colors.push(new Color(color));
}

/** Leaves (instanced) and pots + stems (vertex-coloured) for every plant. */
export function buildPlants(a: KitchenAnchors, simple: boolean) {
  const leaves: Leaves = { matrices: [], colors: [] };
  const pots: BufferGeometry[] = [];
  const rand = rng(97);
  const green = () => GREENS[Math.floor(rand() * GREENS.length)];

  if (a.floorPlant) {
    const p = a.floorPlant;
    const base = new Vector3(p.x, 0, p.z);
    pots.push(colored(new CylinderGeometry(17, 13, 38, 24), "#e9e5de", new Matrix4().setPosition(p.x, 19, p.z)));
    pots.push(colored(new CylinderGeometry(16, 16, 1, 20), "#3e3126", new Matrix4().setPosition(p.x, 36, p.z)));
    const stems = 3;
    const count = simple ? 26 : 70;
    for (let s = 0; s < stems; s++) {
      const ang = (s / stems) * Math.PI * 2 + rand();
      const lean = new Vector3(Math.cos(ang) * 0.22, 1, Math.sin(ang) * 0.22).normalize();
      const height = 95 + rand() * 45;
      const start = base.clone().add(new Vector3(0, 36, 0));
      const end = start.clone().addScaledVector(lean, height);
      pots.push(colored(rod(start, end, 0.9, 6), "#5b4632"));
      for (let i = 0; i < count / stems; i++) {
        const t = 0.35 + rand() * 0.65;
        const at = start.clone().lerp(end, t);
        const around = rand() * Math.PI * 2;
        const dir = new Vector3(Math.cos(around), 0.9 + rand() * 0.8, Math.sin(around));
        addLeaf(leaves, at, dir, rand() * Math.PI, 15 + rand() * 9, green());
      }
    }
  }

  for (const h of a.herbs) {
    const m = new Matrix4().makeRotationY(h.rotY).setPosition(h.x, h.y, h.z);
    pots.push(colored(new CylinderGeometry(5.8, 4.6, 10, 16), "#b5654a", new Matrix4().copy(m).multiply(new Matrix4().makeTranslation(0, 5, 0))));
    pots.push(colored(new CylinderGeometry(5.3, 5.3, 0.6, 12), "#3e3126", new Matrix4().copy(m).multiply(new Matrix4().makeTranslation(0, 9.6, 0))));
    const n = simple ? 7 : 14;
    for (let i = 0; i < n; i++) {
      const around = rand() * Math.PI * 2;
      const r = rand() * 2.5;
      const at = new Vector3(h.x + Math.cos(around) * r, h.y + 9.8 + rand() * 4, h.z + Math.sin(around) * r);
      const dir = new Vector3(Math.cos(around), 1.4 + rand(), Math.sin(around));
      addLeaf(leaves, at, dir, rand() * Math.PI, 5 + rand() * 3, green());
    }
  }

  if (a.trailing && !simple) {
    const t = a.trailing;
    const m = new Matrix4().makeRotationY(t.rotY).setPosition(t.x, t.y, t.z);
    pots.push(colored(new CylinderGeometry(8, 6.5, 12, 18), "#efece6", new Matrix4().copy(m).multiply(new Matrix4().makeTranslation(0, 6, 0))));
    const local = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(m);
    for (let s = 0; s < 5; s++) {
      const x0 = -8 + s * 4 + rand() * 2;
      const drop = 28 + rand() * 32;
      const steps = 9;
      for (let i = 0; i < steps; i++) {
        const f = i / (steps - 1);
        // over the top edge towards the front (local +z), then down the doors
        const z = f < 0.3 ? 4 + (f / 0.3) * 16 : 20.5 + Math.sin(f * 3) * 1.5;
        const y = f < 0.3 ? 12 : 12 - ((f - 0.3) / 0.7) * drop;
        const at = local(x0 + Math.sin(f * 5 + s) * 3, y, z);
        const out = new Vector3(Math.sin(t.rotY), 0, Math.cos(t.rotY));
        const dir = out.clone().multiplyScalar(0.6).add(new Vector3(rand() - 0.5, -0.4 - rand() * 0.4, rand() - 0.5));
        addLeaf(leaves, at, dir, rand() * Math.PI, 5 + rand() * 2.5, green());
      }
    }
    for (let i = 0; i < 8; i++) {
      const at = local((rand() - 0.5) * 10, 12 + rand() * 4, (rand() - 0.5) * 10);
      addLeaf(leaves, at, new Vector3(rand() - 0.5, 1, rand() - 0.5), rand() * Math.PI, 6, green());
    }
  }

  return { leaves, pots: pots.length ? merge(pots) : null };
}

/* ---------------------------------------------------------------- */
/* Props                                                             */
/* ---------------------------------------------------------------- */

/** Give a geometry a flat vertex colour and optionally transform it. */
function colored(g: BufferGeometry, hex: string, m?: Matrix4) {
  if (m) g.applyMatrix4(m);
  const c = new Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new Float32BufferAttribute(arr, 3));
  return g;
}

function boxAt(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

function cylAt(rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 18) {
  const g = new CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  return g;
}

/**
 * Coffee machine, kettle, cutting board and fruit bowl, each standing on its
 * anchor (y = the surface it sits on). Returns two merged, vertex-coloured
 * geometries: matte parts and metal parts.
 */
export function buildProps(a: KitchenAnchors) {
  const matte: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const put = (list: BufferGeometry[], g: BufferGeometry, hex: string, p: Placement) => list.push(colored(g, hex, placeMatrix(p)));

  if (a.coffee) {
    const p = a.coffee;
    put(matte, boxAt(22, 32, 28, 0, 16, 0), "#1f2023", p);
    put(metal, boxAt(22.4, 1, 28.4, 0, 32.4, 0), "#c9ccd0", p);
    put(metal, boxAt(16, 1.2, 9, 0, 3.6, 17), "#c9ccd0", p);
    put(metal, boxAt(6, 4, 4, 0, 22, 15.5), "#c9ccd0", p);
    put(matte, cylAt(3.4, 3, 7, 0, 7.8, 17), "#f4f1ec", p);
    put(matte, boxAt(14, 3, 0.6, 0, 27.5, 14.3), "#2c2d30", p);
  }
  if (a.kettle) {
    const p = a.kettle;
    put(matte, cylAt(9.2, 9.6, 1.6, 0, 0.8, 0, 24), "#1f2023", p);
    put(metal, cylAt(7, 8.6, 18, 0, 10.6, 0, 24), "#d0d3d6", p);
    put(matte, cylAt(5, 5.4, 1.4, 0, 20.3, 0, 18), "#1f2023", p);
    put(matte, cylAt(1.2, 1.2, 1.6, 0, 21.6, 0, 10), "#1f2023", p);
    put(matte, boxAt(2.2, 2.2, 13, -0.5, 23, -2), "#1f2023", p);
    put(matte, boxAt(2.2, 13, 2.2, -0.5, 16, -8.2), "#1f2023", p);
    const spout = rod(new Vector3(0, 12, 7.5), new Vector3(0, 17.5, 12.5), 1.1);
    put(metal, spout, "#d0d3d6", p);
  }
  if (a.board) {
    const p = a.board;
    put(matte, boxAt(42, 2, 26, 0, 1, 0), "#c49a6c", p);
    put(matte, boxAt(8, 2.2, 1.2, 21.5, 1, 0), "#a27b52", p);
    const lemon = new SphereGeometry(3.6, 14, 10);
    lemon.scale(1.15, 1, 1);
    put(matte, lemon.translate(8, 5.4, 3), "#e8c94a", p);
    put(matte, new SphereGeometry(3.6, 14, 10).scale(1.15, 1, 1).translate(13, 5.4, -4), "#e8c94a", p);
  }
  if (a.bowl) {
    const p = a.bowl;
    const profile = [
      new Vector2(0, 0),
      new Vector2(6, 0),
      new Vector2(11.5, 3.2),
      new Vector2(14.5, 8.5),
      new Vector2(13.8, 8.8),
      new Vector2(10.8, 3.8),
      new Vector2(5.6, 0.9),
      new Vector2(0, 0.9),
    ];
    put(matte, new LatheGeometry(profile, 28), "#f2efe9", p);
    const fruit: [number, number, number, string][] = [
      [-4, 6.4, 0, "#e8892b"],
      [4, 6.4, -1.5, "#b8352a"],
      [0, 6.4, 5, "#8db33a"],
      [0.5, 10.5, 0.8, "#e8892b"],
      [-1, 6.6, -6, "#e8c94a"],
    ];
    for (const [x, y, z, hex] of fruit) put(matte, new SphereGeometry(4.2, 14, 10).translate(x, y, z), hex, p);
  }
  return {
    matte: matte.length ? merge(matte) : null,
    metal: metal.length ? merge(metal) : null,
  };
}

export { colored };

/**
 * The design in a link: `#d=<code>`, where the code is what differs from the
 * starting design, as JSON, deflated where the browser can (prefix "z") or
 * plain (prefix "j"), in base64url. Opening the link rebuilds the same
 * kitchen through sanitizeState, so a bad or old link just falls back to
 * the defaults.
 */
import type { KitchenState } from "./types";

function toBase64Url(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes.slice().buffer]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Code for the link: only the parts of `state` that differ from `base`. */
export async function packDesign(state: KitchenState, base: KitchenState): Promise<string> {
  const diff: Record<string, unknown> = {};
  const from = base as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(state)) {
    if (v !== undefined && JSON.stringify(v) !== JSON.stringify(from[k])) diff[k] = v;
  }
  const json = new TextEncoder().encode(JSON.stringify(diff));
  if (typeof CompressionStream === "function") {
    try {
      return `z${toBase64Url(await through(json, new CompressionStream("deflate-raw")))}`;
    } catch {
      // Older browser without raw deflate: plain JSON below.
    }
  }
  return `j${toBase64Url(json)}`;
}

/** The design saved in a link code (unchecked: pass it through sanitizeState). */
export async function unpackDesign(code: string): Promise<unknown> {
  const bytes = fromBase64Url(code.slice(1));
  const json = code[0] === "z" ? await through(bytes, new DecompressionStream("deflate-raw")) : bytes;
  return JSON.parse(new TextDecoder().decode(json));
}

/** `#d=<code>` in the address, or null. */
export function designInHash(hash: string): string | null {
  return /^#d=([zj][\w-]+)$/.exec(hash)?.[1] ?? null;
}

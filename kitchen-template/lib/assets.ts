/**
 * Build-time image lookups (server components only: uses node:fs).
 *
 * scripts/optimize-images.mjs runs before `next build` / `next dev` and
 * writes lighter WebP copies of everything in public/brands and
 * public/configurator to public/_img/, plus .generated/images.json with
 * the sizes. Here we turn a public path into an <img> source set, falling
 * back to the original file when no copy exists.
 */
import fs from "node:fs";
import path from "node:path";

interface ManifestEntry {
  width: number;
  height: number;
  variants: { src: string; width: number }[];
}

export interface Picture {
  /** Original file (full quality). */
  original: string;
  /** Default source for <img src>. */
  src: string;
  srcSet?: string;
  /** Largest light copy, for lightboxes and canvas drawing. */
  large: string;
  width?: number;
  height?: number;
}

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const IMAGE_EXT = /\.(jpe?g|png|webp|avif)$/i;

let manifest: Record<string, ManifestEntry> | null = null;
function readManifest() {
  if (manifest) return manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(ROOT, ".generated/images.json"), "utf8"));
  } catch {
    manifest = {};
  }
  return manifest!;
}

const exists = (publicPath: string) => fs.existsSync(path.join(PUBLIC, publicPath));

/** Picture for a file in public/, or null when the file is not there. */
export function picture(publicPath: string | undefined): Picture | null {
  if (!publicPath || !exists(publicPath)) return null;
  const entry = readManifest()[publicPath];
  if (!entry || entry.variants.length === 0) {
    return { original: publicPath, src: publicPath, large: publicPath, width: entry?.width, height: entry?.height };
  }
  const v = entry.variants;
  return {
    original: publicPath,
    src: v[Math.min(1, v.length - 1)].src,
    srcSet: v.map((x) => `${x.src} ${x.width}w`).join(", "),
    large: v[v.length - 1].src,
    width: entry.width,
    height: entry.height,
  };
}

/** Photos in a public/ folder, sorted by file name (1, 2, 10 in that order). */
export function folderPictures(folder: string | undefined): Picture[] {
  if (!folder) return [];
  const dir = path.join(PUBLIC, folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => IMAGE_EXT.test(f))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((f) => picture(`${folder}/${f}`))
    .filter((p): p is Picture => p !== null);
}

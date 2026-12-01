// Runs before `next build` and `next dev` (see package.json).
//
// Writes light WebP copies of every image in public/brands/ and
// public/configurator/ to public/_img/ (same folders, "-<width>.webp"),
// and their sizes to .generated/images.json, which lib/assets.ts reads.
// Photos (any "gallery" folder, configurator renders) get 480-1600 px
// copies; logos get 240-720 px copies. Unchanged files are skipped.
// Without sharp the site still builds and uses the original files.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");
const outDir = join(pub, "_img");
const manifestFile = join(root, ".generated/images.json");
const SOURCES = ["brands", "configurator"];
const IMAGE = /\.(jpe?g|png|webp|avif)$/i;
const PHOTO = { widths: [160, 480, 800, 1200, 1600], quality: 70 };
const GRAPHIC = { widths: [240, 480, 720], quality: 82 };

let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.log("optimize-images: sharp is not installed, using the original images.");
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? walk(p) : IMAGE.test(d.name) ? [p] : [];
  });
}

/** Width and height from the PNG or JPEG header, for when sharp is missing. */
function headerSize(file) {
  const b = readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  return { width: 0, height: 0 };
}

const toUrl = (abs) => "/" + relative(pub, abs).split(sep).join("/");
const manifest = {};
const keep = new Set();
let written = 0;

for (const file of SOURCES.flatMap((s) => walk(join(pub, s)))) {
  const url = toUrl(file);
  const isPhoto = /\/gallery\//.test(url) || url.startsWith("/configurator/");
  const policy = isPhoto ? PHOTO : GRAPHIC;

  if (!sharp) {
    manifest[url] = { ...headerSize(file), variants: [] };
    continue;
  }

  const meta = await sharp(file).metadata();
  // EXIF orientations 5-8 are rotated by 90 degrees: swap the sides.
  const turned = (meta.orientation ?? 1) >= 5;
  const width = turned ? meta.height : meta.width;
  const height = turned ? meta.width : meta.height;
  const max = policy.widths[policy.widths.length - 1];
  const widths = policy.widths.filter((w) => w < width);
  if (width <= max && !widths.includes(width)) widths.push(width);

  const variants = [];
  const srcTime = statSync(file).mtimeMs;
  for (const w of widths) {
    const target = join(outDir, relative(pub, file)).replace(/\.[^.]+$/, `-${w}.webp`);
    keep.add(target);
    if (!existsSync(target) || statSync(target).mtimeMs < srcTime) {
      mkdirSync(dirname(target), { recursive: true });
      await sharp(file).rotate().resize({ width: w }).webp({ quality: policy.quality, effort: 5 }).toFile(target);
      written++;
    }
    variants.push({ src: toUrl(target), width: w });
  }
  manifest[url] = { width, height, variants };
}

// Remove copies whose source image was deleted.
for (const f of walk(outDir)) if (!keep.has(f)) rmSync(f);

mkdirSync(dirname(manifestFile), { recursive: true });
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
console.log(`optimize-images: ${Object.keys(manifest).length} images, ${keep.size} web copies (${written} new).`);

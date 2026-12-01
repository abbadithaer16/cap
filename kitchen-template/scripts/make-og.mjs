// Builds the 1200 x 630 link-preview image: the light logo on black on the
// left, a project photo on the right, an accent line between them.
//
//   node scripts/make-og.mjs <logo for dark backgrounds> <photo> [accent] [output]
//   node scripts/make-og.mjs public/brands/alman/logo-transparent.png \
//     public/brands/alman/gallery/alman-01-greige-black-marble.webp "#F5821F" public/og.jpg
import sharp from "sharp";

const [logo, photo, accent = "#F5821F", out = "public/og.jpg"] = process.argv.slice(2);
if (!logo || !photo) {
  console.error("Usage: node scripts/make-og.mjs <logo> <photo> [accent] [output]");
  process.exit(1);
}

const W = 1200;
const H = 630;
const HALF = 600;
const LINE = 6;

const logoPng = await sharp(logo).resize({ width: 480, height: 220, fit: "inside" }).png().toBuffer();
const { width: lw, height: lh } = await sharp(logoPng).metadata();
const photoJpg = await sharp(photo).rotate().resize(W - HALF - LINE, H, { fit: "cover", position: "centre" }).toBuffer();

await sharp({ create: { width: W, height: H, channels: 3, background: "#000000" } })
  .composite([
    { input: logoPng, left: Math.round((HALF - lw) / 2), top: Math.round((H - lh) / 2) },
    { input: { create: { width: LINE, height: H, channels: 3, background: accent } }, left: HALF, top: 0 },
    { input: photoJpg, left: HALF + LINE, top: 0 },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(out);

console.log(`Wrote ${out} (${W}x${H})`);

// Runs after `next build` (see package.json).
//
// public/ holds the files of every brand (public/brands/<brand>/), and Next
// copies all of it into the static site. This removes the other brands'
// files from the site that was just built, so each site only ships its own:
//   npm run build               -> out/        (brand.config.ts)
//   BRAND=<id> npm run build    -> out-<id>/   (brands/<id>/brand.config.ts)
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const brand = process.env.BRAND?.trim() || null;
const site = join(root, brand ? `out-${brand}` : "out");
if (!existsSync(site)) {
  console.error(`finish-build: ${site} not found (did next build run?)`);
  process.exit(1);
}

const dirs = (p) => (existsSync(p) ? readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);
/** Brands with a config in brands/<id>/brand.config.ts (their files are in public/brands/<id>/). */
const extraBrands = dirs(join(root, "brands")).filter((id) => existsSync(join(root, "brands", id, "brand.config.ts")));
/** Asset folders in public/brands/ that the built brand does not use. */
const otherFolders = brand ? dirs(join(root, "public/brands")).filter((id) => id !== brand) : extraBrands;

/** Files of the default brand outside public/brands/ (e.g. "/og.jpg"), read from brand.config.ts. */
function defaultBrandRootFiles() {
  const text = readFileSync(join(root, "brand.config.ts"), "utf8");
  return [...text.matchAll(/:\s*"(\/[^"/]+\.(?:jpe?g|png|webp|avif|svg|ico))"/gi)].map((m) => m[1]);
}

const removed = [];
const remove = (rel) => {
  const p = join(site, rel);
  if (!existsSync(p)) return;
  rmSync(p, { recursive: true, force: true });
  removed.push(rel);
};
for (const id of otherFolders) {
  remove(`brands/${id}`);
  remove(`_img/brands/${id}`);
}
if (brand) for (const f of defaultBrandRootFiles()) remove(f.slice(1));

console.log(`finish-build: ${brand ?? "default brand"} -> ${site.slice(root.length + 1)}/${removed.length ? `, removed ${removed.join(", ")}` : ""}`);

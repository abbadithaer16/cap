// Zips the static export (out/, the folder with index.html and _next/) into
// site-deploy.zip, with index.html at the root of the archive.
// With BRAND=<id>: out-<id>/ into <id>-deploy.zip.
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const brand = process.env.BRAND?.trim();
const out = resolve(root, brand ? `out-${brand}` : "out");
const zip = resolve(root, brand ? `${brand}-deploy.zip` : "site-deploy.zip");
if (!existsSync(resolve(out, "index.html"))) {
  throw new Error(`Run \`${brand ? `BRAND=${brand} ` : ""}npm run build\` first: ${out}/index.html is missing.`);
}
rmSync(zip, { force: true });
execFileSync("zip", ["-r", "-X", "-q", zip, "."], { cwd: out, stdio: "inherit" });
console.log(`Wrote ${zip}`);

/**
 * Builds the downloadable PNG: the current 3D view with a light strip
 * underneath carrying the brand and the chosen options, so the image still
 * makes sense when it is forwarded on WhatsApp without the message.
 * Colours and fonts come from the page (brand CSS variables).
 */
import type { SummaryItem } from "./message";
import type { BrandInfo } from "./types";

export interface SnapshotStyle {
  dir: "ltr" | "rtl";
  /** CSS font-family lists for the title and the option lines. */
  displayFont: string;
  bodyFont: string;
  /** Strip background, text and accent line colours. */
  background: string;
  ink: string;
  accent: string;
  separator: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Groups "Key: value" items into lines that fit the image width. */
function wrapItems(ctx: CanvasRenderingContext2D, items: SummaryItem[], maxWidth: number, separator: string) {
  const lines: string[] = [];
  let line = "";
  for (const [k, v] of items) {
    const part = `${k}: ${v}`;
    const next = line ? `${line}${separator}${part}` : part;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = part;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function composeSnapshot(
  view: HTMLCanvasElement,
  brand: BrandInfo,
  title: string,
  items: SummaryItem[],
  style: SnapshotStyle,
): Promise<Blob | null> {
  const W = view.width;
  const unit = Math.max(0.8, W / 900);
  const pad = Math.round(28 * unit);
  const lineH = Math.round(30 * unit);
  const accentH = Math.max(3, Math.round(4 * unit));
  const bodySize = Math.round(18 * unit);

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  measure.font = `400 ${bodySize}px ${style.bodyFont}`;
  measure.direction = style.dir;
  const lines = wrapItems(measure, items, W - pad * 2, ` ${style.separator.trim() || "·"} `);

  const logo = brand.logo ? await loadImage(brand.logo) : null;
  const logoH = Math.round(34 * unit);
  const logoW = logo ? (logo.width / logo.height) * logoH : 0;
  const showLogo = logo && logoW < W * 0.45;

  const headH = Math.max(logoH, Math.round(30 * unit));
  const stripH = accentH + pad + headH + Math.round(18 * unit) + lines.length * lineH + pad;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = view.height + stripH;
  const ctx = out.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(view, 0, 0);
  ctx.fillStyle = style.background;
  ctx.fillRect(0, view.height, W, stripH);
  ctx.fillStyle = style.accent;
  ctx.fillRect(0, view.height, W, accentH);

  const rtl = style.dir === "rtl";
  const start = rtl ? W - pad : pad;
  ctx.direction = style.dir;
  ctx.textAlign = rtl ? "right" : "left";
  ctx.textBaseline = "middle";

  // Heading row: logo at the end side, "Brand — title" at the start side.
  const rowY = view.height + accentH + pad;
  if (showLogo && logo) ctx.drawImage(logo, rtl ? pad : W - pad - logoW, rowY + (headH - logoH) / 2, logoW, logoH);
  ctx.fillStyle = style.ink;
  ctx.font = `700 ${Math.round(24 * unit)}px ${style.displayFont}`;
  ctx.fillText(`${brand.name} — ${title}`, start, rowY + headH / 2, W - pad * 3 - (showLogo ? logoW : 0));

  ctx.textBaseline = "top";
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = style.ink;
  ctx.font = `400 ${bodySize}px ${style.bodyFont}`;
  let y = rowY + headH + Math.round(18 * unit);
  for (const line of lines) {
    ctx.fillText(line, start, y, W - pad * 2);
    y += lineH;
  }

  return new Promise((resolve) => out.toBlob((b) => resolve(b), "image/png"));
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

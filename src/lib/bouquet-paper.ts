import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { PAPER_BASE, type PaperLayer } from "@/lib/bouquet-layout";

/**
 * The wrapping paper in any colour. The base is one photographed white wrapping (two layers:
 * the whole wrapping behind the flowers, and its front below the rim of the opening, which is
 * drawn over them). A colour is applied by keeping the photo's light and shade – folds, creases
 * and the satin of the ribbon stay, only the paper changes colour.
 */

/** Luminance range of the white base paper (1st and 99th percentile). */
const SHADE_MIN = 0.56, SHADE_MAX = 0.985;

const bases = new Map<string, Promise<Buffer>>();
function loadBase(layer: PaperLayer, origin: string): Promise<Buffer> {
  const src = PAPER_BASE[layer];
  let p = bases.get(src);
  if (!p) {
    p = fs.readFile(path.join(process.cwd(), "public", src)).catch(async () => {
      const res = await fetch(`${origin}${src}`);
      if (!res.ok) throw new Error(`paper base ${src}: ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    });
    bases.set(src, p);
    p.catch(() => bases.delete(src));
  }
  return p;
}

/** RGBA pixels of one layer in `hex` (`#rrggbb`), at the base size. */
async function tinted(layer: PaperLayer, hex: string, origin: string) {
  const { data, info } = await sharp(await loadBase(layer, origin)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255];
  const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  // Dark papers need a wider range and a little sheen, or their folds drown; light ones keep the photo's soft shading.
  const lo = lum < 0.3 ? 0.42 : lum > 0.85 ? 0.66 : 0.52;
  const hi = lum < 0.3 ? 1.5 : 1.03;
  const sheen = lum < 0.3 ? 34 : 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    const s = Math.pow(Math.max(0, Math.min(1, (l - SHADE_MIN) / (SHADE_MAX - SHADE_MIN))), 1.15);
    const k = lo + (hi - lo) * s, add = sheen * s * s;
    data[i] = Math.min(255, Math.round(c[0] * k + add));
    data[i + 1] = Math.min(255, Math.round(c[1] * k + add));
    data[i + 2] = Math.min(255, Math.round(c[2] * k + add));
  }
  return { data, info };
}

const rendered = new Map<string, Promise<Buffer>>();
const MAX_CACHED = 40;

/** One paper layer in `hex` as WebP of the given width (cached per server instance). */
export function paperImage(layer: PaperLayer, hex: string, opts: { origin: string; width?: number }): Promise<Buffer> {
  const width = opts.width ?? 720;
  const key = `${layer}:${hex}:${width}`;
  let p = rendered.get(key);
  if (!p) {
    p = tinted(layer, hex, opts.origin).then(({ data, info }) =>
      sharp(data, { raw: info }).resize({ width }).webp({ quality: 86, alphaQuality: 92 }).toBuffer());
    rendered.set(key, p);
    p.catch(() => rendered.delete(key));
    if (rendered.size > MAX_CACHED) rendered.delete(rendered.keys().next().value as string);
  }
  return p;
}

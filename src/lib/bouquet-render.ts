import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { STAGE_ASPECT, type BouquetLayer } from "@/lib/bouquet-layout";

/**
 * Renders the layers of `layoutBouquet` into one JPEG (cart, order page, mails) – the same
 * picture the configurator shows with CSS layers.
 */

const BACKGROUND = "#f1ebe0";
const cache = new Map<string, Promise<Buffer>>();

/** Layer images live in `public/images/konfigurator`; where `public/` is not on disk (serverless), they are fetched from the site. */
function loadImage(src: string, origin: string): Promise<Buffer> {
  let p = cache.get(src);
  if (!p) {
    if (!/^\/images\/konfigurator\/[a-z0-9-]+\.webp$/.test(src)) return Promise.reject(new Error(`unexpected layer image: ${src}`));
    p = fs.readFile(path.join(process.cwd(), "public", src)).catch(async () => {
      const res = await fetch(`${origin}${src}`);
      if (!res.ok) throw new Error(`layer image ${src}: ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    });
    cache.set(src, p);
    p.catch(() => cache.delete(src));
  }
  return p;
}

export async function renderBouquet(layers: BouquetLayer[], opts: { origin: string; width?: number }): Promise<Buffer> {
  const W = opts.width ?? 640, H = Math.round(W * STAGE_ASPECT);
  // Rotated stems reach beyond the stage: draw on a padded canvas and cut the stage out.
  const pad = Math.round(W * 0.6);
  const overlays = await Promise.all(layers.map(async (l) => {
    const w = Math.max(1, Math.round(l.w * W)), h = Math.max(1, Math.round(l.h * W));
    const img = sharp(await loadImage(l.image, opts.origin)).resize(w, h, { fit: "fill" });
    const { data, info } = await (l.angle ? img.rotate(l.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }) : img).png().toBuffer({ resolveWithObject: true });
    // The box turns around its bottom centre; sharp turns around the image centre.
    const rad = (l.angle * Math.PI) / 180;
    const cx = (l.x + l.w / 2) * W + (h / 2) * Math.sin(rad);
    const cy = (l.y + l.h) * W - (h / 2) * Math.cos(rad);
    return { input: data, left: Math.round(pad + cx - info.width / 2), top: Math.round(pad + cy - info.height / 2) };
  }));
  const canvas = await sharp({ create: { width: W + 2 * pad, height: H + 2 * pad, channels: 3, background: BACKGROUND } })
    .composite(overlays.filter((o) => o.left >= 0 && o.top >= 0))
    .png({ compressionLevel: 1 })
    .toBuffer();
  return sharp(canvas).extract({ left: pad, top: pad, width: W, height: H }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

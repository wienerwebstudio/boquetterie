import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { STAGE_ASPECT, type BouquetPicture } from "@/lib/bouquet-layout";
import { paperImage } from "@/lib/bouquet-paper";

/**
 * Renders the picture of `layoutBouquet` into one JPEG (cart, order page, mails) – the same
 * picture the configurator shows with HTML layers: wrapping, foliage, blooms, front of the wrapping.
 */

const BACKGROUND = "#efe8dc";
const cache = new Map<string, Promise<Buffer>>();

/** Flower images live in `public/images/konfigurator`; where `public/` is not on disk (serverless), they are fetched from the site. */
function loadImage(src: string, origin: string): Promise<Buffer> {
  let p = cache.get(src);
  if (!p) {
    if (!/^\/images\/konfigurator\/[a-z0-9-]+\.webp$/.test(src)) return Promise.reject(new Error(`unexpected flower image: ${src}`));
    p = fs.readFile(path.join(process.cwd(), "public", src)).catch(async () => {
      const res = await fetch(`${origin}${src}`);
      if (!res.ok) throw new Error(`flower image ${src}: ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    });
    cache.set(src, p);
    p.catch(() => cache.delete(src));
  }
  return p;
}

export async function renderBouquet(picture: BouquetPicture, opts: { origin: string; width?: number }): Promise<Buffer> {
  const W = opts.width ?? 640, H = Math.round(W * STAGE_ASPECT);
  const { paper, foliage } = picture;
  const paperWidth = Math.round(paper.w * W), paperPos = { left: Math.round(paper.x * W), top: Math.round(paper.y * W) };
  const [back, front, flowers] = await Promise.all([
    paperImage("back", paper.color, { origin: opts.origin, width: paperWidth }),
    paperImage("front", paper.color, { origin: opts.origin, width: paperWidth }),
    Promise.all(picture.items.map(async (it) => {
      const side = Math.max(1, Math.round(it.size * W));
      const img = sharp(await loadImage(it.image, opts.origin)).resize(side, side, { fit: "fill" });
      const { data, info } = await (it.rot ? img.rotate(it.rot, { background: { r: 0, g: 0, b: 0, alpha: 0 } }) : img).png().toBuffer({ resolveWithObject: true });
      // sharp turns around the image centre, like the page does – the centre stays where it is.
      return { input: data, left: Math.round(it.x * W - info.width / 2), top: Math.round(it.y * W - info.height / 2), width: info.width, height: info.height };
    })),
  ]);
  // Soft-edged, so the leaves fade into the paper instead of ending in a hard circle.
  const leaves = foliage
    ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="g"><stop offset="0.6" stop-color="#22382a"/><stop offset="0.86" stop-color="#1b2e22" stop-opacity="0.92"/><stop offset="1" stop-color="#17271d" stop-opacity="0"/></radialGradient></defs><circle cx="${(foliage.x * W).toFixed(1)}" cy="${(foliage.y * W).toFixed(1)}" r="${(foliage.r * W).toFixed(1)}" fill="url(#g)"/></svg>`), left: 0, top: 0 }]
    : [];
  // Cut-outs may reach a little beyond the stage (greenery at the top): draw on a padded canvas and cut the stage out.
  const pad = Math.round(W * 0.2);
  const at = <T extends { left: number; top: number }>(layer: T): T => ({ ...layer, left: layer.left + pad, top: layer.top + pad });
  const canvas = await sharp({ create: { width: W + 2 * pad, height: H + 2 * pad, channels: 3, background: BACKGROUND } })
    .composite([
      at({ input: back, ...paperPos }),
      ...leaves.map(at),
      ...flowers.map(({ input, left, top }) => at({ input, left, top })),
      at({ input: front, ...paperPos }),
    ])
    .png({ compressionLevel: 1 })
    .toBuffer();
  return sharp(canvas).extract({ left: pad, top: pad, width: W, height: H }).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

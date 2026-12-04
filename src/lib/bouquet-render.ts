import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { FLOOR, SCENE, SHADE_STOPS, SHADOW_STOPS, STAGE_ASPECT, type GradientStop, type BouquetPicture } from "@/lib/bouquet-layout";
import { paperImage } from "@/lib/bouquet-paper";

/**
 * Renders the picture of `layoutBouquet` into one JPEG (cart, order page, mails) – the same
 * picture the configurator shows with HTML layers: the room, the shadow on the sideboard, wrapping,
 * foliage, blooms, shade, front of the wrapping.
 */

const BACKGROUND = "#efe8dc";
const stops = (list: GradientStop[]) => list.map(([at, color, alpha]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${alpha}"/>`).join("");
const cache = new Map<string, Promise<Buffer>>();

/** Flower images and the room live in `public/images/konfigurator`; where `public/` is not on disk (serverless), they are fetched from the site. */
function loadImage(src: string, origin: string): Promise<Buffer> {
  let p = cache.get(src);
  if (!p) {
    if (!/^\/images\/konfigurator\/(?:szene\/)?[a-z0-9-]+\.webp$/.test(src)) return Promise.reject(new Error(`unexpected flower image: ${src}`));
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
  const { paper, foliage, shadow, shade } = picture;
  const paperWidth = Math.round(paper.w * W), paperPos = { left: Math.round(paper.x * W), top: Math.round(paper.y * W) };
  const [scene, back, front, flowers] = await Promise.all([
    // The room, enlarged, with its sideboard under the foot of the bouquet (as the page places it).
    loadImage(SCENE.src, opts.origin).then((img) => {
      const w = Math.round(W * SCENE.zoom), h = Math.round(W * SCENE.zoom * STAGE_ASPECT);
      const top = Math.max(0, Math.min(h - H, Math.round(SCENE.foot * h - FLOOR * W)));
      return sharp(img).resize(w, h, { fit: "fill" }).extract({ left: Math.round((w - W) / 2), top, width: W, height: H }).toBuffer();
    }).catch(() => null),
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
  const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);
  const px = (v: number) => (v * W).toFixed(1);
  const ground = [{ input: svg(`<defs><radialGradient id="s">${stops(SHADOW_STOPS)}</radialGradient></defs><ellipse cx="${px(shadow.x)}" cy="${px(shadow.y)}" rx="${px(shadow.rx)}" ry="${px(shadow.ry)}" fill="url(#s)"/>`), left: 0, top: 0 }];
  const dome = shade
    ? [{ input: svg(`<defs><radialGradient id="d">${stops(SHADE_STOPS)}</radialGradient></defs><circle cx="${px(shade.x)}" cy="${px(shade.y)}" r="${px(shade.r)}" fill="url(#d)"/>`), left: 0, top: 0 }]
    : [];
  // Foliage and shade end at the outline of the wrapping – above it they would darken the wall behind the bouquet.
  const outline = leaves.length || dome.length
    ? await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: back, ...paperPos }]).png({ compressionLevel: 1 }).toBuffer()
    : null;
  const inPaper = async <T extends { input: Buffer }>(layers: T[]): Promise<T[]> =>
    Promise.all(layers.map(async (layer) => ({ ...layer, input: await sharp(layer.input).resize(W, H).composite([{ input: outline!, blend: "dest-in" }]).png({ compressionLevel: 1 }).toBuffer() })));
  const [maskedLeaves, maskedDome] = [await inPaper(leaves), await inPaper(dome)];
  // Cut-outs may reach a little beyond the stage (greenery at the top): draw on a padded canvas and cut the stage out.
  const pad = Math.round(W * 0.2);
  const at = <T extends { left: number; top: number }>(layer: T): T => ({ ...layer, left: layer.left + pad, top: layer.top + pad });
  const canvas = await sharp({ create: { width: W + 2 * pad, height: H + 2 * pad, channels: 3, background: BACKGROUND } })
    .composite([
      ...(scene ? [at({ input: scene, left: 0, top: 0 })] : []),
      ...ground.map(at),
      at({ input: back, ...paperPos }),
      ...maskedLeaves.map(at),
      ...flowers.map(({ input, left, top }) => at({ input, left, top })),
      ...maskedDome.map(at),
      at({ input: front, ...paperPos }),
    ])
    .png({ compressionLevel: 1 })
    .toBuffer();
  return sharp(canvas).extract({ left: pad, top: pad, width: W, height: H }).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

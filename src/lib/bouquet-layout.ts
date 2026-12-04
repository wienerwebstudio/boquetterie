/**
 * The picture of a self-bound bouquet – a round dome of blooms in a photographed wrapping,
 * seen from the front like the bouquets in the shop. Pure: the page (HTML layers) and the
 * server renderer (sharp, `bouquet-render.ts`) draw exactly what this returns, so the same
 * selection always gives the same picture.
 *
 * Layers, back to front: the wrapping, dark foliage, the blooms, the front of the wrapping
 * (everything below the rim of its opening – the blooms sit IN the paper).
 *
 * Units: fractions of the stage WIDTH; the stage is `STAGE_ASPECT` times as high as wide.
 * Every flower image is a square cut-out with the bloom in the middle; `x`/`y` is its centre.
 */
import type { BouquetRole, BouquetSelection, ConfiguratorConfig } from "@/types";
import { bouquetOrder } from "@/lib/configurator";

export const STAGE_ASPECT = 1.4;

export type PaperLayer = "back" | "front";
/** The photographed white wrapping every colour is made from (see `bouquet-paper.ts`). */
export const PAPER_BASE: Record<PaperLayer, string> = {
  back: "/images/konfigurator/papier/basis-hinten.webp",
  front: "/images/konfigurator/papier/basis-vorne.webp",
};
/**
 * Geometry of that photo in units of its width: height, and the opening the flowers sit in
 * (an ellipse; `basis-vorne` is the photo below the lower half of it).
 */
const PAPER = { aspect: 1.245, cup: { x: 0.503, y: 0.292, a: 0.312, b: 0.124 } } as const;

export interface BouquetItem {
  key: string;
  role: BouquetRole;
  flowerId: string;
  image: string;
  x: number; y: number;
  /** Side of the square image. */
  size: number;
  /** Degrees, clockwise, around the centre. */
  rot: number;
  /** Focal blooms: place in the arrangement (0 = middle). */
  slot?: number;
}

export interface BouquetPicture {
  /** The wrapping: its colour and where the photo sits on the stage (top-left corner, width, height). */
  paper: { color: string; x: number; y: number; w: number; h: number };
  /** Dark leaves behind the blooms, so gaps between them show green instead of paper. `null`: empty bouquet. */
  foliage: { x: number; y: number; r: number } | null;
  /** In paint order. */
  items: BouquetItem[];
}

const GOLDEN_ANGLE = 2.39996323;
/** Blooms sit a little closer vertically than horizontally – a dome seen slightly from above. */
const SQUASH = 0.95;
const DEFAULT_PAPER = "#c59a6b";

const round = (n: number, f = 1e4) => Math.round(n * f) / f;

/** Places of `n` blooms in units of one bloom diameter, from the middle outwards. */
export function domeSlots(n: number): { x: number; y: number }[] {
  if (n <= 0) return [];
  if (n === 1) return [{ x: 0, y: 0 }];
  const ring = (count: number, radius: number, start: number) =>
    Array.from({ length: count }, (_, i) => ({ x: radius * Math.cos(start + (i * 2 * Math.PI) / count), y: radius * Math.sin(start + (i * 2 * Math.PI) / count) }));
  // Few blooms: a symmetric ring (with a bloom in the middle from six on) – a spiral looks lopsided here.
  if (n <= 5) return ring(n, 0.46 / Math.sin(Math.PI / n), n === 2 ? 0 : -Math.PI / 2);
  if (n <= 7) return [{ x: 0, y: 0 }, ...ring(n - 1, 0.94, -Math.PI / 2)];
  // More: a sunflower spiral fills a disc evenly for every count.
  const pts = Array.from({ length: n }, (_, k) => {
    const r = 0.455 * Math.sqrt(k + 0.5), t = k * GOLDEN_ANGLE;
    return { x: r * Math.cos(t), y: r * Math.sin(t) };
  });
  // The first points of the spiral are off-centre: move the whole disc onto its centroid.
  const cx = pts.reduce((s, p) => s + p.x, 0) / n, cy = pts.reduce((s, p) => s + p.y, 0) / n;
  return pts.map((p) => ({ x: p.x - cx, y: p.y - cy }));
}

/** Small deterministic generator (same selection → same picture). */
function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function layoutBouquet(config: Pick<ConfiguratorConfig, "flowers" | "papers">, sel: BouquetSelection): BouquetPicture {
  const paper = config.papers.find((p) => p.id === sel.paperId) ?? config.papers[0];
  const flowerOf = new Map(config.flowers.map((f) => [f.id, f]));
  const order = bouquetOrder(config, sel);
  const n = order.length;

  // The wrapping grows a little with the bouquet and stands on the bottom of the stage.
  const pw = 0.8 + 0.18 * Math.min(1, n / 22);
  const paperBox = { x: (1 - pw) / 2, y: STAGE_ASPECT - pw * PAPER.aspect - 0.012, w: pw, h: pw * PAPER.aspect };
  // The dome of blooms sits in the opening: a little wider than high, rising above the rim, its lower edge behind the front paper.
  const dome = pw * (0.288 + 0.042 * Math.min(1, n / 40));
  const CENTER = { x: paperBox.x + PAPER.cup.x * pw, y: paperBox.y + (PAPER.cup.y - 0.062) * pw };

  // Bloom diameter: shrinks with the count so the dome always fits the opening.
  const slots = domeSlots(n);
  const reach = slots.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.y)), 0);
  const d = Math.min(0.2, dome / (reach + 0.58));
  const R = reach * d; // centre of the outermost bloom
  const items: (BouquetItem & { z: number })[] = [];

  const seen: Record<string, number> = {};
  order.forEach((id, slot) => {
    const f = flowerOf.get(id)!;
    const p = slots[slot];
    const x = CENTER.x + p.x * d, y = CENTER.y + p.y * d * SQUASH;
    const nth = (seen[id] = (seen[id] ?? 0) + 1) - 1;
    items.push({ key: `${id}#${nth}`, role: "focal", flowerId: id, image: f.image, x, y, size: d * 1.62, rot: R > 0 ? (p.x * d / (R + d / 2)) * 16 : 0, slot, z: y });
  });

  const others = (role: BouquetRole) => {
    const out: string[] = [];
    for (const id of Object.keys(sel.stems).sort()) if (flowerOf.get(id)?.role === role) for (let i = 0; i < sel.stems[id]; i++) out.push(id);
    return out;
  };
  const rand = rng(n * 31 + Object.keys(sel.stems).length);
  const rim = Math.max(R, d * 0.4);
  const push = (id: string, role: BouquetRole, x: number, y: number, size: number, rot: number, z: number) => {
    const nth = (seen[id] = (seen[id] ?? 0) + 1) - 1;
    items.push({ key: `${id}#${nth}`, role, flowerId: id, image: flowerOf.get(id)!.image, x, y, size, rot, z });
  };
  // Greenery frames the dome: alternating left/right from the top, pointing outwards, behind the blooms.
  others("green").forEach((id, i) => {
    const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.42 + Math.floor(i / 2) * 0.62);
    const r = rim + d * 0.32;
    push(id, "green", CENTER.x + r * Math.cos(a), CENTER.y + r * Math.sin(a) * SQUASH, Math.max(d * 1.75, 0.18), ((a + Math.PI / 2) * 180) / Math.PI, -10 + i * 0.001);
  });
  // Fillers (baby's breath, berries …) sit between the blooms, on top.
  others("filler").forEach((id, i) => {
    const t = (i + 0.5) * GOLDEN_ANGLE * 1.7 + 1, r = rim * (0.35 + 0.6 * rand());
    push(id, "filler", CENTER.x + r * Math.cos(t), CENTER.y + r * Math.sin(t) * SQUASH, Math.max(d * 1.15, 0.13), (rand() - 0.5) * 40, 5 + i * 0.001);
  });
  // Decoration picks stand out in front.
  others("deco").forEach((id, i) => {
    const t = 0.7 + i * 1.26, r = rim * 0.5;
    push(id, "deco", CENTER.x + r * Math.cos(t), CENTER.y + r * Math.sin(t) * SQUASH, Math.max(d * 0.95, 0.11), 0, 9 + i);
  });

  items.sort((a, b) => a.z - b.z);
  return {
    paper: { color: paperColor(paper?.color), x: round(paperBox.x), y: round(paperBox.y), w: round(paperBox.w), h: round(paperBox.h) },
    foliage: items.length ? { x: round(CENTER.x), y: round(CENTER.y), r: round((reach + 0.5) * d) } : null,
    items: items.map((it): BouquetItem => ({
      key: it.key, role: it.role, flowerId: it.flowerId, image: it.image,
      x: round(it.x), y: round(it.y), size: round(it.size), rot: round(it.rot, 100),
      ...(it.slot !== undefined ? { slot: it.slot } : {}),
    })),
  };
}

/* ---------------- paper ---------------- */

const HEX = /^#[0-9a-f]{6}$/i;

/** A valid lower-case `#rrggbb`; anything else becomes the default (kraft). */
export function paperColor(color: string | undefined): string {
  return color && HEX.test(color) ? color.toLowerCase() : DEFAULT_PAPER;
}

/**
 * Colours with a pre-rendered file in `public/images/konfigurator/papier` (the papers of the
 * repository). Any other colour – added in the admin – is rendered on demand by
 * `/api/configurator/paper/…`. Keep in sync with the files (tests/unit/configurator.test.ts checks it).
 */
export const STATIC_PAPER_COLORS: ReadonlySet<string> = new Set(["f2b8c6", "f7f4ee", "dd4f8b", "8a68b5", "6d2f3b", "1f1f22", "2f4a34", "3d6eb5", "c59a6b"]);

export function paperImageUrl(color: string, layer: PaperLayer): string {
  const hex = paperColor(color).slice(1);
  return STATIC_PAPER_COLORS.has(hex)
    ? `/images/konfigurator/papier/${hex}-${layer === "back" ? "hinten" : "vorne"}.webp`
    : `/api/configurator/paper/${hex}/${layer}`;
}

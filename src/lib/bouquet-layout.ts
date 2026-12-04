/**
 * Deterministic picture of a self-bound bouquet: where every stem sits in the paper.
 * Pure – the page (CSS layers) and the server renderer (sharp, `bouquet-render.ts`) draw
 * the same layers, so the same selection always gives the same image.
 *
 * Units: fractions of the stage WIDTH. The stage is `STAGE_ASPECT` times as high as wide.
 * Every stem image is 2:3 with the stem end at the bottom centre; it is rotated around
 * that point (`angle` in degrees, clockwise).
 */
import type { BouquetRole, BouquetSelection, ConfiguratorConfig } from "@/types";

export const STAGE_ASPECT = 1.08;

export interface BouquetLayer {
  key: string;
  kind: "paper-back" | "stem" | "paper-front";
  image: string;
  /** Unrotated box. */
  x: number; y: number; w: number; h: number;
  angle: number;
}

/** Where all stems meet (tip of the paper cone). */
const PIVOT = { x: 0.5, y: STAGE_ASPECT * 0.985 };
const STEM_HEIGHT = STAGE_ASPECT * 0.86;
const LENGTH: Record<BouquetRole, number> = { focal: 1, filler: 1, green: 1.14, deco: 0.86 };
const GOLDEN_ANGLE = 2.39996323;

const box = (h: number, anchorX: number, anchorY: number) => {
  const w = (h * 2) / 3;
  return { x: PIVOT.x - w * anchorX, y: PIVOT.y - h * anchorY, w, h };
};

export function layoutBouquet(config: Pick<ConfiguratorConfig, "flowers" | "papers">, sel: BouquetSelection): BouquetLayer[] {
  const paper = config.papers.find((p) => p.id === sel.paperId) ?? config.papers[0];
  const flowerOf = new Map(config.flowers.map((f) => [f.id, f]));
  const ids = Object.keys(sel.stems).filter((id) => flowerOf.has(id) && sel.stems[id] > 0).sort();

  // One entry per stem, round-robin over the flowers so equal ones do not clump.
  const stems: { id: string; n: number }[] = [];
  for (let round = 0, added = true; added; round++) {
    added = false;
    for (const id of ids) if (sel.stems[id] > round) { stems.push({ id, n: round }); added = true; }
  }
  const of = (role: BouquetRole) => stems.filter((s) => flowerOf.get(s.id)!.role === role);
  const greens = of("green");
  const main = [...of("focal"), ...of("filler")]; // focal flowers in the middle, fillers further out
  const deco = of("deco");
  const spread = Math.min(34, 9 + 2.6 * main.length);

  const placed: { id: string; n: number; angle: number; len: number; z: number }[] = [];
  // Greenery frames the bouquet: alternating left/right at the outer edge, behind everything.
  greens.forEach(({ id, n }, i) => {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    placed.push({ id, n, angle: side * Math.max(4, spread + 2 - k * 9), len: LENGTH.green - k * 0.03, z: -10 + i * 0.001 });
  });
  // Flowers on a sunflower disc: x → angle, y → depth (back rows stand higher and are drawn first).
  main.forEach(({ id, n }, k) => {
    const r = Math.sqrt((k + 0.5) / main.length), phi = k * GOLDEN_ANGLE;
    const x = r * Math.cos(phi), y = r * Math.sin(phi);
    placed.push({ id, n, angle: x * spread, len: LENGTH[flowerOf.get(id)!.role] * (0.9 + 0.1 * (1 - x * x) + 0.1 * y), z: -y + k * 0.0001 });
  });
  deco.forEach(({ id, n }, i) => placed.push({ id, n, angle: (i % 2 ? 1 : -1) * (6 + 9 * Math.floor(i / 2)) + 3, len: LENGTH.deco, z: 10 + i }));
  placed.sort((a, b) => a.z - b.z);

  const round = (n: number) => Math.round(n * 1e4) / 1e4;
  const layer = (key: string, kind: BouquetLayer["kind"], image: string, b: ReturnType<typeof box>, angle = 0): BouquetLayer =>
    ({ key, kind, image, x: round(b.x), y: round(b.y), w: round(b.w), h: round(b.h), angle: Math.round(angle * 100) / 100 });

  const layers: BouquetLayer[] = [];
  if (paper) layers.push(layer("paper-back", "paper-back", paper.imageBack, box(STAGE_ASPECT * 0.9, 0.48, 0.915)));
  // Keys are stable per stem ("third red rose"), so a changed selection moves stems instead of redrawing them.
  placed.forEach((s) => layers.push(layer(`${s.id}#${s.n}`, "stem", flowerOf.get(s.id)!.image, box(STEM_HEIGHT * s.len, 0.5, 1), s.angle)));
  if (paper) layers.push(layer("paper-front", "paper-front", paper.imageFront, box(STAGE_ASPECT * 0.8, 0.493, 0.967)));
  return layers;
}

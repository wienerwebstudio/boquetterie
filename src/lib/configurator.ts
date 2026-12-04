/**
 * "Strauß selbst binden" – rules and prices of the bouquet configurator.
 * Pure & isomorphic: the page uses it for the running price, the server for the
 * authoritative one (`checkBouquet` in `resolveLines`). Prices only ever come from
 * `content/configurator.json`.
 */
import type { BouquetSelection, ConfiguratorConfig, ConfiguratorFlower, ConfiguratorPaper, OrderBouquet } from "@/types";

/** `productId` of a self-bound bouquet in cart, payload and order line. */
export const CONFIGURATOR_PRODUCT_ID = "configurator";
export const CONFIGURATOR_PATH = "/strauss-binden";
/** Rendered preview of a composition: `${BOUQUET_PREVIEW_PREFIX}${bouquetCode(sel)}`. */
export const BOUQUET_PREVIEW_PREFIX = "/api/configurator/preview/";

/** Hard caps, independent of the admin settings (bound the payload and the preview renderer). */
export const MAX_PER_FLOWER = 40;
export const MAX_DECO = 5;
export const MAX_UNCOUNTED_GREEN = 10;
export const MAX_TOTAL_STEMS = 80;

const round2 = (n: number) => Math.round(n * 100) / 100;

export const isBouquetPreview = (src: string | undefined | null) => Boolean(src?.startsWith(BOUQUET_PREVIEW_PREFIX));

/* ---------------- availability ---------------- */

export function tierPrice(config: ConfiguratorConfig, flower: Pick<ConfiguratorFlower, "tier">): number | null {
  const price = config.tiers.find((t) => t.id === flower.tier)?.price;
  return typeof price === "number" && price > 0 ? price : null;
}

export const activeFlowers = (config: ConfiguratorConfig) => config.flowers.filter((f) => f.active);
export const activePapers = (config: ConfiguratorConfig) => config.papers.filter((p) => p.active);

/** What is still missing before the configurator can take orders (German – shown in the admin). */
export function configuratorIssues(config: ConfiguratorConfig): string[] {
  const issues: string[] = [];
  const flowers = activeFlowers(config);
  if (!flowers.length) issues.push("Keine Blume ist aktiv.");
  const tiersWithoutPrice = config.tiers.filter((t) => flowers.some((f) => f.tier === t.id) && tierPrice(config, { tier: t.id }) === null);
  if (tiersWithoutPrice.length) issues.push(`Preis pro Stiel fehlt: ${tiersWithoutPrice.map((t) => t.label).join(", ")}.`);
  const unknownTier = flowers.filter((f) => !config.tiers.some((t) => t.id === f.tier));
  if (unknownTier.length) issues.push(`Unbekannte Preisstufe bei: ${unknownTier.map((f) => f.name).join(", ")}.`);
  const papers = activePapers(config);
  if (!papers.length) issues.push("Kein Papier ist aktiv.");
  if (papers.some((p) => typeof p.price !== "number" || p.price < 0)) issues.push("Preis fürs Papier fehlt (0 = kostenlos).");
  if (typeof config.bindingFee !== "number" || config.bindingFee < 0) issues.push("Bindegebühr fehlt (0 = keine).");
  if (!(config.minStems >= 1) || !(config.maxStems >= config.minStems)) issues.push("Mindest- und Höchstzahl der Stiele prüfen.");
  return issues;
}

export const configuratorReady = (config: ConfiguratorConfig) => configuratorIssues(config).length === 0;
/** Visible to customers and orderable. */
export const configuratorLive = (config: ConfiguratorConfig) => config.enabled && configuratorReady(config);

/* ---------------- counting ---------------- */

type Stems = BouquetSelection["stems"];

export function stemTotals(config: ConfiguratorConfig, stems: Stems) {
  let counted = 0, green = 0, deco = 0, total = 0;
  for (const [id, q] of Object.entries(stems)) {
    const flower = config.flowers.find((f) => f.id === id);
    if (!flower || !(q > 0)) continue;
    total += q;
    if (flower.role === "deco") deco += q;
    else if (flower.role === "green") { green += q; if (config.greenCounts) counted += q; }
    else counted += q;
  }
  return { counted, green, deco, total };
}

/** Whether one more stem of this flower may be added. */
export function canAdd(config: ConfiguratorConfig, stems: Stems, flower: ConfiguratorFlower): boolean {
  const t = stemTotals(config, stems);
  if ((stems[flower.id] ?? 0) >= MAX_PER_FLOWER || t.total >= MAX_TOTAL_STEMS) return false;
  if (flower.role === "deco") return t.deco < MAX_DECO;
  if (flower.role === "green" && !config.greenCounts) return t.green < MAX_UNCOUNTED_GREEN;
  return t.counted < config.maxStems;
}

/* ---------------- price & validation ---------------- */

export type BouquetErrorCode = "paper" | "unknown" | "min" | "max" | "price";

export type BouquetCheck =
  | { ok: true; bouquet: OrderBouquet; total: number; counted: number; stemCount: number }
  | { ok: false; code: BouquetErrorCode };

/**
 * Validates a composition against the current config and prices it. `total` is the price of
 * ONE bouquet (stems + paper + binding). Inactive flowers, unknown ids and missing prices fail.
 */
export function checkBouquet(config: ConfiguratorConfig, sel: BouquetSelection): BouquetCheck {
  const paper = activePapers(config).find((p) => p.id === sel.paperId);
  if (!paper) return { ok: false, code: "paper" };
  if (typeof paper.price !== "number" || paper.price < 0 || typeof config.bindingFee !== "number" || config.bindingFee < 0) return { ok: false, code: "price" };
  const lines: OrderBouquet["stems"] = [];
  // Config order, so the composition always reads the same.
  for (const flower of config.flowers) {
    const quantity = sel.stems[flower.id];
    if (quantity === undefined) continue;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_PER_FLOWER) return { ok: false, code: "unknown" };
    if (!flower.active) return { ok: false, code: "unknown" };
    const unitPrice = tierPrice(config, flower);
    if (unitPrice === null) return { ok: false, code: "price" };
    lines.push({ id: flower.id, name: flower.name, quantity, unitPrice });
  }
  if (lines.length !== Object.keys(sel.stems).length) return { ok: false, code: "unknown" };
  const t = stemTotals(config, sel.stems);
  if (t.counted < config.minStems) return { ok: false, code: "min" };
  if (t.counted > config.maxStems || t.deco > MAX_DECO || t.total > MAX_TOTAL_STEMS || (!config.greenCounts && t.green > MAX_UNCOUNTED_GREEN)) return { ok: false, code: "max" };
  const total = round2(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0) + paper.price + config.bindingFee);
  return {
    ok: true, total, counted: t.counted, stemCount: t.total,
    bouquet: { paperId: paper.id, paperName: paper.name, paperPrice: paper.price, bindingFee: config.bindingFee, stems: lines },
  };
}

/**
 * Running price while the customer is still choosing (no min/max check). `null` while a price
 * of something chosen is not set yet (admin preview before the prices are entered).
 */
export function runningPrice(config: ConfiguratorConfig, sel: BouquetSelection): number | null {
  const paper: ConfiguratorPaper | undefined = config.papers.find((p) => p.id === sel.paperId);
  if (!paper || typeof paper.price !== "number" || typeof config.bindingFee !== "number") return null;
  let sum = paper.price + config.bindingFee;
  for (const [id, q] of Object.entries(sel.stems)) {
    const flower = config.flowers.find((f) => f.id === id);
    if (!flower) continue;
    const p = tierPrice(config, flower);
    if (p === null) return null;
    sum += p * q;
  }
  return round2(sum);
}

/* ---------------- arrangement ---------------- */

type Flowers = Pick<ConfiguratorConfig, "flowers">;

/** Ids of the focal flowers in a selection (the blooms that get a place in the dome), sorted. */
function focalIds(config: Flowers, stems: Stems): string[] {
  return Object.keys(stems).filter((id) => stems[id] > 0 && config.flowers.find((f) => f.id === id)?.role === "focal").sort();
}

/** Default arrangement: the flowers take turns, so equal ones do not clump. */
export function defaultOrder(config: Flowers, stems: Stems): string[] {
  const ids = focalIds(config, stems);
  const out: string[] = [];
  for (let round = 0, added = true; added; round++) {
    added = false;
    for (const id of ids) if (stems[id] > round) { out.push(id); added = true; }
  }
  return out;
}

/** The arrangement to draw: the customer's `order` when it matches the stems exactly, else the default. */
export function bouquetOrder(config: Flowers, sel: BouquetSelection): string[] {
  const fallback = defaultOrder(config, sel.stems);
  if (!sel.order || sel.order.length !== fallback.length) return fallback;
  const left: Record<string, number> = {};
  for (const id of fallback) left[id] = (left[id] ?? 0) + 1;
  for (const id of sel.order) { if (!left[id]) return fallback; left[id]--; }
  return sel.order;
}

/* ---------------- places chosen by hand ---------------- */

/** A place is stored in steps, so page, picture code and server draw exactly the same. */
const SPOT_STEPS = 62;
/** Steps cover offsets of ±`SPOT_SPAN` (in units of the bouquet's radius) around the middle of the dome. */
const SPOT_SPAN = 1.3;
const SPOT_KEY = /^([a-z0-9]+(?:-[a-z0-9]+)*)#(\d{1,2})$/;

/** Step → offset from the middle of the dome, in units of the bouquet's radius. */
export const spotOffset = (step: number) => ((step - (SPOT_STEPS - 1) / 2) / ((SPOT_STEPS - 1) / 2)) * SPOT_SPAN;
/** Offset → nearest step. */
export const spotStep = (offset: number) => Math.max(0, Math.min(SPOT_STEPS - 1, Math.round((offset / SPOT_SPAN) * ((SPOT_STEPS - 1) / 2) + (SPOT_STEPS - 1) / 2)));

const validStep = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < SPOT_STEPS;

/** The entries of `spots` that point at a stem of the selection, in a fixed order. Without `config` the role is not checked. */
export function bouquetSpots(sel: BouquetSelection, config?: Flowers): Record<string, [number, number]> {
  const out: [string, number, [number, number]][] = [];
  for (const [key, value] of Object.entries(sel.spots ?? {})) {
    const m = SPOT_KEY.exec(key);
    if (!m || !Array.isArray(value) || value.length !== 2 || !validStep(value[0]) || !validStep(value[1])) continue;
    const n = Number(m[2]);
    if (!(n < (sel.stems[m[1]] ?? 0)) || `${m[1]}#${n}` !== key) continue;
    if (config) { const role = config.flowers.find((f) => f.id === m[1])?.role; if (!role || role === "focal") continue; }
    out.push([m[1], n, [value[0], value[1]]]);
  }
  out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  return Object.fromEntries(out.map(([id, n, v]) => [`${id}#${n}`, v]));
}

/* ---------------- text & code ---------------- */

/** "3 × Rose Dunkelrot" per line, then the paper – what the florist binds. `names` translates flower ids (customer mails). */
export function describeBouquet(bouquet: OrderBouquet, opts: { paperLabel?: string; names?: Record<string, string | undefined> } = {}): string {
  return [
    ...bouquet.stems.map((s) => `${s.quantity} × ${opts.names?.[s.id] || s.name}`),
    `${opts.paperLabel ?? "Papier"}: ${bouquet.paperName}`,
  ].join("\n");
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ORDER_CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * URL-safe, canonical code of a composition: `kraft_eukalyptus.2_rose-dunkelrot.3` (stems sorted by id).
 * An arrangement follows after `~`: one character per place, the index of the flower in the sorted
 * stem list (`kraft_rose-pink.2_rose-rot.1~010`). Places chosen by hand follow after a second `~`:
 * four characters per stem – flower index, number of the stem, and the two steps of its place.
 */
export function bouquetCode(sel: BouquetSelection): string {
  const stems = Object.entries(sel.stems).filter(([, q]) => q > 0).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const code = [sel.paperId, ...stems.map(([id, q]) => `${id}.${q}`)].join("_");
  if (stems.length > ORDER_CHARS.length) return code;
  const index = new Map(stems.map(([id], i) => [id, i]));
  const order = sel.order?.length && sel.order.every((id) => index.has(id)) ? sel.order.map((id) => ORDER_CHARS[index.get(id)!]).join("") : "";
  const spots = Object.entries(bouquetSpots(sel)).map(([key, [x, y]]) => {
    const at = key.lastIndexOf("#");
    return ORDER_CHARS[index.get(key.slice(0, at))!] + ORDER_CHARS[Number(key.slice(at + 1))] + ORDER_CHARS[x] + ORDER_CHARS[y];
  }).join("");
  return spots ? `${code}~${order}~${spots}` : order ? `${code}~${order}` : code;
}

export function parseBouquetCode(input: string): BouquetSelection | null {
  if (!input || input.length > 2600) return null;
  const [code, orderPart, spotPart, ...rest] = input.split("~");
  if (rest.length) return null;
  const [paperId, ...parts] = code.split("_");
  if (!ID.test(paperId) || parts.length > 80) return null;
  const stems: Stems = {};
  let total = 0;
  for (const part of parts) {
    const dot = part.lastIndexOf(".");
    const id = part.slice(0, dot);
    const q = Number(part.slice(dot + 1));
    if (dot < 1 || !ID.test(id) || !Number.isInteger(q) || q < 1 || q > MAX_PER_FLOWER || id in stems) return null;
    stems[id] = q;
    total += q;
  }
  if (total > MAX_TOTAL_STEMS) return null;
  if (orderPart === undefined) return { paperId, stems };
  const ids = Object.keys(stems).sort();
  // With places after a second `~` the arrangement may be empty (`…~~0a3k`).
  if ((!orderPart && spotPart === undefined) || orderPart.length > MAX_TOTAL_STEMS) return null;
  const order: string[] = [];
  for (const ch of orderPart) {
    const id = ids[ORDER_CHARS.indexOf(ch)];
    if (!id) return null;
    order.push(id);
  }
  const sel: BouquetSelection = { paperId, stems, ...(order.length ? { order } : {}) };
  if (spotPart === undefined) return sel;
  if (!spotPart || spotPart.length % 4 || spotPart.length > MAX_TOTAL_STEMS * 4) return null;
  const spots: Record<string, [number, number]> = {};
  for (let i = 0; i < spotPart.length; i += 4) {
    const [id, n, x, y] = [ids[ORDER_CHARS.indexOf(spotPart[i])], ORDER_CHARS.indexOf(spotPart[i + 1]), ORDER_CHARS.indexOf(spotPart[i + 2]), ORDER_CHARS.indexOf(spotPart[i + 3])];
    if (!id || n < 0 || n >= stems[id] || x < 0 || y < 0 || `${id}#${n}` in spots) return null;
    spots[`${id}#${n}`] = [x, y];
  }
  return { ...sel, spots };
}

export const bouquetPreviewUrl = (sel: BouquetSelection) => `${BOUQUET_PREVIEW_PREFIX}${bouquetCode(sel)}`;

/** Structural check of a selection from an untrusted JSON body. */
export function parseBouquetSelection(input: unknown): BouquetSelection | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const { paperId, stems } = input as Record<string, unknown>;
  if (typeof paperId !== "string" || !ID.test(paperId) || paperId.length > 40) return null;
  if (!stems || typeof stems !== "object" || Array.isArray(stems)) return null;
  const entries = Object.entries(stems as Record<string, unknown>);
  if (!entries.length || entries.length > 80) return null;
  const out: Stems = {};
  for (const [id, q] of entries) {
    if (!ID.test(id) || id.length > 60 || typeof q !== "number" || !Number.isInteger(q) || q < 1 || q > MAX_PER_FLOWER) return null;
    out[id] = q;
  }
  const { order, spots } = input as Record<string, unknown>;
  const sel: BouquetSelection = { paperId, stems: out };
  if (order !== undefined) {
    if (!Array.isArray(order) || order.length > MAX_TOTAL_STEMS || order.some((id) => typeof id !== "string" || !(id in out))) return null;
    sel.order = order as string[];
  }
  if (spots !== undefined) {
    if (!spots || typeof spots !== "object" || Array.isArray(spots)) return null;
    const entries = Object.entries(spots as Record<string, unknown>);
    if (entries.length > MAX_TOTAL_STEMS) return null;
    const kept = bouquetSpots({ ...sel, spots: spots as Record<string, [number, number]> });
    // Every entry must be a place of a stem that is in the bouquet – nothing is dropped silently.
    if (Object.keys(kept).length !== entries.length) return null;
    if (entries.length) sel.spots = kept;
  }
  return sel;
}

/**
 * Builds the common analysis form `SeoWindowData` from API day rows (shards + daily totals) or
 * from a CSV snapshot, and picks the current / previous period. Pure.
 */
import type { SeoComparison, SeoCsvImport, SeoDailyTotal, SeoMetrics, SeoWindowData } from "@/lib/seo/types";
import type { DayRow } from "@/lib/seo/shards";
import { normalizePagePath, normalizeQuery } from "@/lib/seo/normalize";

export const emptyMetrics = (): SeoMetrics => ({ clicks: 0, impressions: 0, posWeighted: 0 });

export function addInto(target: SeoMetrics, clicks: number, impressions: number, position: number) {
  target.clicks += clicks;
  target.impressions += impressions;
  target.posWeighted += position * impressions;
}

/** Impression-weighted average position (0 without impressions). */
export const avgPosition = (m: Pick<SeoMetrics, "impressions" | "posWeighted">) => (m.impressions > 0 ? m.posWeighted / m.impressions : 0);
export const ctrOf = (m: Pick<SeoMetrics, "clicks" | "impressions">) => (m.impressions > 0 ? m.clicks / m.impressions : 0);

function bump<K>(map: Map<K, SeoMetrics>, key: K, clicks: number, impressions: number, position: number) {
  let m = map.get(key);
  if (!m) { m = emptyMetrics(); map.set(key, m); }
  addInto(m, clicks, impressions, position);
}
function bump2(map: Map<string, Map<string, SeoMetrics>>, a: string, b: string, clicks: number, impressions: number, position: number) {
  let inner = map.get(a);
  if (!inner) { inner = new Map(); map.set(a, inner); }
  bump(inner, b, clicks, impressions, position);
}

/** Adds n days to a YYYY-MM-DD date (UTC arithmetic, no time zone involved). */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Inclusive number of days between two dates. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;

/** Current window ending at `lastDate` and the equally long window right before it. */
export function windowRanges(lastDate: string, days: number) {
  const from = addDays(lastDate, -(days - 1));
  return { from, to: lastDate, prevFrom: addDays(from, -days), prevTo: addDays(from, -1) };
}

/**
 * API mode: aggregates query×page rows (qp), country×page rows (cp) and daily totals for
 * `from`–`to`. Totals come from the date-only query, which also counts anonymised queries.
 */
export function buildWindow(qp: DayRow[], cp: DayRow[], daily: SeoDailyTotal[], from: string, to: string): SeoWindowData {
  const queries = new Map<string, SeoMetrics>();
  const pages = new Map<string, SeoMetrics>();
  const queryPages = new Map<string, Map<string, SeoMetrics>>();
  const countryPages = new Map<string, Map<string, SeoMetrics>>();
  const countries = new Map<string, SeoMetrics>();
  for (const r of qp) {
    if (r.date < from || r.date > to) continue;
    bump(queries, r.a, r.clicks, r.impressions, r.position);
    bump2(queryPages, r.a, r.b, r.clicks, r.impressions, r.position);
  }
  for (const r of cp) {
    if (r.date < from || r.date > to) continue;
    bump(countries, r.a, r.clicks, r.impressions, r.position);
    bump(pages, r.b, r.clicks, r.impressions, r.position);
    bump2(countryPages, r.a, r.b, r.clicks, r.impressions, r.position);
  }
  // Page totals from country×page (includes anonymised queries); without cp rows from query×page.
  if (!pages.size) for (const [, inner] of queryPages) for (const [page, m] of inner) bump(pages, page, m.clicks, m.impressions, avgPosition(m));
  const total = emptyMetrics();
  for (const d of daily) if (d.date >= from && d.date <= to) addInto(total, d.clicks, d.impressions, d.position);
  return {
    from, to, source: "api",
    totals: { clicks: total.clicks, impressions: total.impressions, ctr: ctrOf(total), position: avgPosition(total) },
    queries, pages, queryPages, countryPages, countries,
  };
}

/** CSV mode: one snapshot = one window. Query×page only when such an export was imported. */
export function windowFromCsv(imp: SeoCsvImport): SeoWindowData {
  const queries = new Map<string, SeoMetrics>();
  const pages = new Map<string, SeoMetrics>();
  const countries = new Map<string, SeoMetrics>();
  for (const r of imp.queries) bump(queries, normalizeQuery(r.key), r.clicks, r.impressions, r.position);
  for (const r of imp.pages) bump(pages, normalizePagePath(r.key), r.clicks, r.impressions, r.position);
  for (const r of imp.countries) bump(countries, r.key, r.clicks, r.impressions, r.position);
  let queryPages: Map<string, Map<string, SeoMetrics>> | null = null;
  if (imp.queryPages.length) {
    queryPages = new Map();
    for (const r of imp.queryPages) bump2(queryPages, normalizeQuery(r.query), normalizePagePath(r.page), r.clicks, r.impressions, r.position);
  }
  const total = emptyMetrics();
  if (imp.dates.length) for (const d of imp.dates) addInto(total, d.clicks, d.impressions, d.position);
  else for (const m of (pages.size ? pages : queries).values()) addInto(total, m.clicks, m.impressions, avgPosition(m));
  return {
    from: imp.from, to: imp.to, source: "csv",
    totals: { clicks: total.clicks, impressions: total.impressions, ctr: ctrOf(total), position: avgPosition(total) },
    queries, pages, queryPages, countryPages: null, countries,
  };
}

/**
 * CSV mode: the newest import (latest end date, then the longest period) is the current window;
 * the previous one is its comparison partner, else an import of the same length that ends the
 * day before.
 */
export function compareFromImports(imports: SeoCsvImport[]): SeoComparison | null {
  if (!imports.length) return null;
  // A snapshot that only holds per-page query exports is not a full period.
  const full = imports.filter((i) => i.queries.length || i.pages.length);
  const sorted = [...(full.length ? full : imports)].sort((a, b) => (a.to === b.to ? daysBetween(b.from, b.to) - daysBetween(a.from, a.to) : a.to < b.to ? 1 : -1));
  const current = sorted[0];
  const days = daysBetween(current.from, current.to);
  const prev = imports.find((i) => i.id !== current.id && (i.compareOf === current.id || current.compareOf === i.id))
    ?? imports.find((i) => i.id !== current.id && i.to === addDays(current.from, -1) && daysBetween(i.from, i.to) === days);
  return { current: windowFromCsv(current), previous: prev ? windowFromCsv(prev) : null, days };
}

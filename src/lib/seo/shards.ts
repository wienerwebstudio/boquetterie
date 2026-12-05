/**
 * Monthly storage of Search Console day rows (API mode): one `data` document per month and kind,
 * dictionary-encoded so a month stays small (`seo-gsc-qp-YYYY-MM`: query × page,
 * `seo-gsc-cp-YYYY-MM`: country × page). Pure.
 *
 * Re-syncing a day REPLACES its rows (`replaceDays`) – the daily sync is idempotent.
 */
import type { SeoShard, SeoShardRow } from "@/lib/seo/types";

export type ShardKind = SeoShard["kind"];

/** One decoded day row. `position` is the average position of the row (as the API returns it). */
export interface DayRow { date: string; a: string; b: string; clicks: number; impressions: number; position: number }

export const shardName = (kind: ShardKind, month: string) => `seo-gsc-${kind}-${month}`;
export const monthOf = (date: string) => date.slice(0, 7);

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export function encodeShard(kind: ShardKind, month: string, rows: DayRow[], fetchedAt: string): SeoShard {
  const keysA: string[] = [];
  const keysB: string[] = [];
  const ia = new Map<string, number>();
  const ib = new Map<string, number>();
  const idx = (map: Map<string, number>, list: string[], key: string) => {
    let i = map.get(key);
    if (i === undefined) { i = list.length; list.push(key); map.set(key, i); }
    return i;
  };
  const out: SeoShardRow[] = [];
  for (const r of rows) {
    if (monthOf(r.date) !== month) continue;
    out.push([Number(r.date.slice(8, 10)), idx(ia, keysA, r.a), idx(ib, keysB, r.b), r.clicks, r.impressions, round(r.position * r.impressions)]);
  }
  out.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  return { v: 1, month, kind, keysA, keysB, rows: out, fetchedAt };
}

export function decodeShard(shard: SeoShard | null | undefined): DayRow[] {
  if (!shard || shard.v !== 1 || !Array.isArray(shard.rows)) return [];
  return shard.rows.map(([day, a, b, clicks, impressions, posWeighted]) => ({
    date: `${shard.month}-${String(day).padStart(2, "0")}`,
    a: shard.keysA[a] ?? "",
    b: shard.keysB[b] ?? "",
    clicks,
    impressions,
    position: impressions > 0 ? posWeighted / impressions : 0,
  }));
}

/**
 * Replaces all rows of `days` (YYYY-MM-DD within `month`) by `rows`. Rows of other days stay.
 * The dictionary is rebuilt, so keys that are no longer used disappear.
 */
export function replaceDays(existing: SeoShard | null, kind: ShardKind, month: string, days: string[], rows: DayRow[], fetchedAt: string): SeoShard {
  const drop = new Set(days.filter((d) => monthOf(d) === month));
  const kept = decodeShard(existing).filter((r) => !drop.has(r.date));
  const added = rows.filter((r) => drop.has(r.date));
  return encodeShard(kind, month, [...kept, ...added], fetchedAt);
}

/** Months (YYYY-MM) touched by an inclusive date range. */
export function monthsBetween(from: string, to: string): string[] {
  if (from > to) return [];
  const out: string[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7));
  const end = to.slice(0, 7);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push(key);
    if (key >= end) break;
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

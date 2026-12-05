/**
 * Expected CTR per position. Starts from an ASSUMPTION (config.ctrPrior – no measured industry
 * value) and moves towards the shop's own CTR per position bucket as data comes in:
 * E = (Σclicks + k · prior) / (Σimpressions + k), then forced to fall monotonically. Pure.
 */
import type { SeoMetrics } from "@/lib/seo/types";

/** Linear interpolation of the prior; constant before the first and after the last point. */
export function priorCtr(position: number, prior: [number, number][]): number {
  if (!prior.length) return 0;
  const p = Math.max(1, position);
  if (p <= prior[0][0]) return prior[0][1];
  for (let i = 1; i < prior.length; i++) {
    const [x1, y1] = prior[i];
    if (p <= x1) {
      const [x0, y0] = prior[i - 1];
      return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0);
    }
  }
  return prior[prior.length - 1][1];
}

export interface CtrBucket { label: string; from: number; to: number; mid: number }
export const CTR_BUCKETS: CtrBucket[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ label: String(i + 1), from: i + 0.5, to: i + 1.5, mid: i + 1 })),
  { label: "11–15", from: 10.5, to: 15.5, mid: 13 },
  { label: "16–20", from: 15.5, to: 20.5, mid: 18 },
  { label: "21–30", from: 20.5, to: 30.5, mid: 25 },
  { label: "31–50", from: 30.5, to: 50.5, mid: 40 },
  { label: "51+", from: 50.5, to: Infinity, mid: 60 },
];
CTR_BUCKETS[0].from = 0;

export function bucketIndex(position: number): number {
  const i = CTR_BUCKETS.findIndex((b) => position >= b.from && position < b.to);
  return i === -1 ? CTR_BUCKETS.length - 1 : i;
}

export interface CtrCurveRow extends CtrBucket { prior: number; clicks: number; impressions: number; expected: number }
export interface CtrCurve { rows: CtrCurveRow[]; prior: [number, number][] }

/**
 * Own curve from non-brand query rows (the caller leaves brand queries out).
 * Rows: one per query with its window metrics.
 */
export function buildCtrCurve(rows: SeoMetrics[], prior: [number, number][], k: number): CtrCurve {
  const acc = CTR_BUCKETS.map(() => ({ clicks: 0, impressions: 0 }));
  for (const m of rows) {
    if (m.impressions <= 0) continue;
    const a = acc[bucketIndex(m.posWeighted / m.impressions)];
    a.clicks += m.clicks;
    a.impressions += m.impressions;
  }
  let running = Infinity;
  const out = CTR_BUCKETS.map((b, i) => {
    const p = priorCtr(b.mid, prior);
    const { clicks, impressions } = acc[i];
    const shrunk = (clicks + k * p) / (impressions + k || 1);
    running = Math.min(running, shrunk);
    return { ...b, prior: p, clicks, impressions, expected: running };
  });
  return { rows: out, prior };
}

/** Expected CTR at a position: prior × (own bucket value / prior of the bucket). Without own data = prior. */
export function expectedCtr(curve: CtrCurve, position: number): number {
  const p = priorCtr(position, curve.prior);
  const row = curve.rows[bucketIndex(position)];
  if (!row || row.prior <= 0) return p;
  return p * (row.expected / row.prior);
}

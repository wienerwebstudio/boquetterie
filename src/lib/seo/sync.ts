import "server-only";
import {
  getSeoGscDaily, getSeoGscMeta, getSeoInspections, getSeoShard, saveSeoGscDaily, saveSeoGscMeta, saveSeoInspections, saveSeoShard,
} from "@/lib/cms";
import { getLocalNow } from "@/lib/delivery";
import { liveLocales } from "@/i18n/config";
import { loadSitemapData } from "@/lib/sitemap-data";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
import { addDays } from "@/lib/seo/aggregate";
import { countryIso3, normalizePagePath, normalizeQuery } from "@/lib/seo/normalize";
import { decodeShard, monthOf, monthsBetween, replaceDays, type DayRow, type ShardKind } from "@/lib/seo/shards";
import { gscConfig, inspectUrl, listSitemaps, querySearchAnalytics, type GscConfig, type GscRow } from "@/lib/seo/gsc-api";
import { GscHttpError } from "@/lib/seo/jwt";
import type { SeoDailyTotal, SeoGscMeta, SeoInspection } from "@/lib/seo/types";

/**
 * Search Console API sync (docs/SEO-DASHBOARD.md). Run daily by /api/cron/seo-sync and by the
 * "Jetzt synchronisieren" button:
 *  1. daily totals (dimension date) for the last 16 months – one cheap request, replaced;
 *  2. the last GSC_SYNC_DAYS (default 5) final days of query×page and country×page – REPLACED
 *     (late final data; re-running is idempotent);
 *  3. backfill: one older month per run until 16 months or the first day with data;
 *  4. sitemap status; optional URL inspection sample (GSC_URL_INSPECTION_DAILY, default 0).
 * Search Console dates are in US Pacific time. Only HTTP status codes are logged.
 */

type Env = Record<string, string | undefined>;
type Fetch = (input: string, init?: RequestInit) => Promise<Response>;
const PT = "America/Los_Angeles";
const HISTORY_DAYS = 486; // ≈ 16 months

export type SeoSyncResult =
  | { ok: true; skipped: "no-gsc" }
  | { ok: true; lastFinalDate: string | null; days: number; rows: number; backfilled: string | null; inspected: number }
  | { ok: false; status: number | string; path: string };

const intEnv = (v: string | undefined, def: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.floor(n)) : def;
};

/** Normalises API rows and merges rows that collapse onto the same keys (e.g. /de/x and /x). */
export function toDayRows(rows: GscRow[], kind: ShardKind): DayRow[] {
  const merged = new Map<string, DayRow & { pw: number }>();
  for (const r of rows) {
    const [date, a0, b0] = r.keys;
    if (!date) continue;
    const a = kind === "qp" ? normalizeQuery(a0 ?? "") : countryIso3(a0 ?? "").toUpperCase();
    const b = normalizePagePath(b0 ?? "");
    const key = `${date}\u0000${a}\u0000${b}`;
    const m = merged.get(key) ?? { date, a, b, clicks: 0, impressions: 0, position: 0, pw: 0 };
    m.clicks += r.clicks;
    m.impressions += r.impressions;
    m.pw += r.position * r.impressions;
    merged.set(key, m);
  }
  return [...merged.values()].map(({ pw, ...r }) => ({ ...r, position: r.impressions > 0 ? pw / r.impressions : 0 }));
}

function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

async function syncRange(cfg: GscConfig, from: string, to: string, fetchImpl: Fetch, at: string): Promise<number> {
  const days = datesBetween(from, to);
  let count = 0;
  for (const kind of ["qp", "cp"] as const) {
    const dims = kind === "qp" ? (["date", "query", "page"] as const) : (["date", "country", "page"] as const);
    const rows = toDayRows(await querySearchAnalytics(cfg, { startDate: from, endDate: to, dimensions: [...dims] }, { fetchImpl }), kind);
    count += rows.length;
    for (const month of monthsBetween(from, to)) {
      const existing = await getSeoShard(kind, month);
      await saveSeoShard(replaceDays(existing, kind, month, days, rows.filter((r) => monthOf(r.date) === month), at));
    }
  }
  return count;
}

const maxDate = (...d: string[]) => d.reduce((a, b) => (b > a ? b : a));
const minDate = (...d: string[]) => d.reduce((a, b) => (b < a ? b : a));
const firstOfMonth = (m: string) => `${m}-01`;
const lastOfMonth = (m: string) => addDays(`${monthOf(addDays(`${m}-28`, 4))}-01`, -1);
const prevMonth = (m: string) => monthOf(addDays(`${m}-01`, -1));

export async function runSeoSync({ env = process.env as Env, fetchImpl = fetch as Fetch, now = new Date() }: { env?: Env; fetchImpl?: Fetch; now?: Date } = {}): Promise<SeoSyncResult> {
  const cfg = gscConfig(env);
  if (!cfg) return { ok: true, skipped: "no-gsc" };
  const at = now.toISOString();
  const meta: SeoGscMeta = { ...(await getSeoGscMeta()), siteUrl: cfg.siteUrl };
  const today = getLocalNow(PT, now).date;
  try {
    /* 1 – daily totals */
    const start = addDays(today, -HISTORY_DAYS);
    const dailyRows = await querySearchAnalytics(cfg, { startDate: start, endDate: addDays(today, -1), dimensions: ["date"] }, { fetchImpl });
    const daily: SeoDailyTotal[] = dailyRows.map((r) => ({ date: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position })).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (daily.length) await saveSeoGscDaily(daily);
    else if (!(await getSeoGscDaily()).length) await saveSeoGscDaily([]);
    const lastFinal = daily.length ? daily[daily.length - 1].date : null;
    let rows = 0;
    let days = 0;
    let backfilled: string | null = null;

    if (lastFinal) {
      /* 2 – recent days (also closes gaps since the last run, max. 31 days) */
      const n = Math.max(1, intEnv(env.GSC_SYNC_DAYS, 5, 31));
      let from = addDays(lastFinal, -(n - 1));
      if (meta.lastFinalDate && meta.lastFinalDate < from) from = maxDate(addDays(meta.lastFinalDate, -2), addDays(lastFinal, -30));
      rows += await syncRange(cfg, from, lastFinal, fetchImpl, at);
      days = datesBetween(from, lastFinal).length;

      /* 3 – backfill one month per run */
      const firstData = daily[0].date;
      const limitMonth = monthOf(start);
      if (!meta.backfillDone) {
        const cursor = meta.backfillCursor ?? monthOf(addDays(from, -1));
        const bFrom = maxDate(firstOfMonth(cursor), start, firstData);
        const bTo = minDate(lastOfMonth(cursor), addDays(from, -1));
        if (cursor >= limitMonth && bFrom <= bTo) {
          rows += await syncRange(cfg, bFrom, bTo, fetchImpl, at);
          backfilled = cursor;
        }
        const next = prevMonth(cursor);
        meta.backfillCursor = next;
        meta.backfillDone = next < limitMonth || lastOfMonth(next) < firstData;
      }
      meta.lastFinalDate = lastFinal;
      meta.firstDate = firstData;
    }

    /* 4 – sitemap status (not critical) */
    try {
      const maps = await listSitemaps(cfg, { fetchImpl });
      meta.sitemaps = maps.map((m) => ({
        path: m.path, lastDownloaded: m.lastDownloaded, lastSubmitted: m.lastSubmitted, isPending: m.isPending,
        errors: Number(m.errors ?? 0), warnings: Number(m.warnings ?? 0),
        submitted: (m.contents ?? []).reduce((s, c) => s + Number(c.submitted ?? 0), 0),
      }));
    } catch (err) {
      if (!(err instanceof GscHttpError)) throw err;
      console.warn(`[seo-sync] ${err.path}: HTTP ${err.status}`);
    }

    /* 5 – optional URL inspection sample */
    const inspected = await inspectSample(cfg, intEnv(env.GSC_URL_INSPECTION_DAILY, 0, 200), today, fetchImpl, at);

    meta.lastSyncAt = at;
    meta.lastError = undefined;
    await saveSeoGscMeta(meta);
    return { ok: true, lastFinalDate: lastFinal, days, rows, backfilled, inspected };
  } catch (err) {
    const status = err instanceof GscHttpError ? err.status : "error";
    const path = err instanceof GscHttpError ? err.path : "sync";
    console.error(`[seo-sync] ${path}: ${typeof status === "number" ? `HTTP ${status}` : status}`);
    await saveSeoGscMeta({ ...meta, lastError: { at, status, path } }).catch(() => undefined);
    return { ok: false, status, path };
  }
}

/** Rotating sample from "in the sitemap, without impressions in 90 days" (never inspected first). */
async function inspectSample(cfg: GscConfig, n: number, today: string, fetchImpl: Fetch, at: string): Promise<number> {
  if (n <= 0) return 0;
  const locales = liveLocales();
  const data = await loadSitemapData(locales);
  const siteUrl = data.siteUrl.replace(/\/$/, "");
  const sitemap = buildSitemapEntries(data, locales).map((e) => normalizePagePath(e.url));
  const from = addDays(today, -90);
  const seen = new Set<string>();
  for (const month of monthsBetween(from, today)) {
    for (const r of decodeShard(await getSeoShard("cp", month))) if (r.date >= from && r.impressions > 0) seen.add(r.b);
  }
  const previous = await getSeoInspections();
  const lastAt = new Map(previous.map((i) => [i.path, i.at]));
  const pick = sitemap.filter((p) => !seen.has(p)).sort((a, b) => (lastAt.get(a) ?? "").localeCompare(lastAt.get(b) ?? "") || a.localeCompare(b)).slice(0, n);
  const results: SeoInspection[] = [];
  for (const path of pick) {
    try {
      const r = await inspectUrl(cfg, `${siteUrl}${path === "/" ? "/" : path}`, { fetchImpl });
      results.push({ path, at, ...r });
    } catch (err) {
      if (!(err instanceof GscHttpError)) throw err;
      console.warn(`[seo-sync] ${err.path}: HTTP ${err.status}`);
      break; // quota or permission – stop for today
    }
  }
  if (results.length) await saveSeoInspections([...previous.filter((i) => !results.some((r) => r.path === i.path)), ...results]);
  return results.length;
}

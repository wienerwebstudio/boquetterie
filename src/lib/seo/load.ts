import "server-only";
import {
  getOrders, getSeoConfigDoc, getSeoCsvImports, getSeoGscDaily, getSeoGscMeta, getSeoInspections, getSeoKeywords, getSeoManualSnapshots,
  getSeoShard, getSeoTaskStates, getSettings,
} from "@/lib/cms";
import { getLocalNow } from "@/lib/delivery";
import { liveLocales } from "@/i18n/config";
import { loadSitemapData } from "@/lib/sitemap-data";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
import { isTestOrder } from "@/lib/analytics-dashboard";
import { mergeSeoConfig } from "@/lib/seo/config";
import { buildWindow, compareFromImports, windowRanges } from "@/lib/seo/aggregate";
import { decodeShard, monthsBetween, type DayRow } from "@/lib/seo/shards";
import { gscConfigured } from "@/lib/seo/gsc-api";
import { normalizePagePath, parsePageUrl } from "@/lib/seo/normalize";
import { adsTaggingWarning, organicMetrics } from "@/lib/seo/organic";
import {
  buildCandidates, cannibalisation, countryLanguageMatrix, curveFor, indexingOverview, keywordTracking, landingPerformance, protectCandidates,
  quickWins, rankingChanges, withTopPageFlips,
} from "@/lib/seo/analysis";
import { buildTasks } from "@/lib/seo/tasks";
import type { SeoComparison, SeoWindowData } from "@/lib/seo/types";

/**
 * Loads everything the admin page /admin/seo shows – only through cms.ts – and runs the pure
 * analyses. Read-only; the only writes are the one-time seeds of keywords/snapshots (cms.ts).
 */

export const SEO_RANGES = [7, 28, 90] as const;
export type SeoRange = (typeof SEO_RANGES)[number];

async function loadShards(from: string, to: string) {
  const months = monthsBetween(from, to);
  const qp: DayRow[] = [];
  const cp: DayRow[] = [];
  const shards = await Promise.all(months.flatMap((m) => [getSeoShard("qp", m), getSeoShard("cp", m)]));
  shards.forEach((s, i) => (i % 2 === 0 ? qp : cp).push(...decodeShard(s)));
  return { qp, cp };
}

export async function loadSeoModule(range: SeoRange = 28) {
  const [settings, storedConfig, keywords, snapshots, imports, states, meta, daily, inspections, orders] = await Promise.all([
    getSettings(), getSeoConfigDoc(), getSeoKeywords(), getSeoManualSnapshots(), getSeoCsvImports(), getSeoTaskStates(),
    getSeoGscMeta(), getSeoGscDaily(), getSeoInspections(), getOrders(),
  ]);
  const cfg = mergeSeoConfig(storedConfig);
  const today = getLocalNow(settings.timezone || "Europe/Vienna").date;
  const apiConfigured = gscConfigured();

  /* Data windows: API day rows when synced, else the CSV snapshots. */
  let mode: "api" | "csv" | "none" = "none";
  let cmp: SeoComparison | null = null;
  let valueWindow: SeoWindowData | null = null;
  let qpRows: DayRow[] = [];
  if (meta.lastFinalDate && daily.length) {
    mode = "api";
    const r = windowRanges(meta.lastFinalDate, range);
    const v = windowRanges(meta.lastFinalDate, 90);
    const from = r.prevFrom < v.from ? r.prevFrom : v.from;
    const { qp, cp } = await loadShards(from, meta.lastFinalDate);
    cmp = { current: buildWindow(qp, cp, daily, r.from, r.to), previous: buildWindow(qp, cp, daily, r.prevFrom, r.prevTo), days: range };
    valueWindow = range === 90 ? cmp.current : buildWindow(qp, cp, daily, v.from, v.to);
    qpRows = qp;
  } else if (imports.length) {
    mode = "csv";
    cmp = compareFromImports(imports);
    valueWindow = cmp?.current ?? null;
  }

  /* Sitemap = indexable URLs (same gate as the robots meta). */
  const locales = liveLocales();
  const sitemapData = await loadSitemapData(locales);
  const sitemapList = buildSitemapEntries(sitemapData, locales).map((e) => normalizePagePath(e.url));
  const sitemapPaths = new Set(sitemapList);
  const inspectionMap = new Map(inspections.map((i) => [i.path, i]));

  const realOrders = orders.filter((o) => !isTestOrder(o));
  const valueFrom = valueWindow?.from ?? windowRanges(today, 90).from;
  const valueTo = valueWindow?.to ?? today;
  const organicValue = organicMetrics(realOrders, valueFrom, valueTo, { useGrossProfit: cfg.useGrossProfit });
  const curFrom = cmp?.current.from ?? windowRanges(today, range).from;
  const curTo = cmp?.current.to ?? today;
  const organicCurrent = organicMetrics(realOrders, curFrom, curTo, { useGrossProfit: cfg.useGrossProfit });
  const shifted = windowRanges(curTo, cmp?.days ?? range);
  const prevFrom = cmp?.previous?.from ?? shifted.prevFrom;
  const prevTo = cmp?.previous?.to ?? shifted.prevTo;
  const organicPrevious = organicMetrics(realOrders, prevFrom, prevTo, { useGrossProfit: cfg.useGrossProfit });

  const curve = cmp ? curveFor(cmp.current, cfg) : curveFor(emptyWindow(today), cfg);
  const candidates = cmp && valueWindow
    ? buildCandidates({ cmp, cfg, curve, keywords, sitemapPaths, inspections: inspectionMap, organic: organicValue, valueWindow })
    : [];
  const protect = cmp && valueWindow ? protectCandidates({ cmp, cfg, organic: organicValue, valueWindow }) : [];
  const cannibal = cmp ? cannibalisation(cmp.current, cfg, keywords) : null;
  const tasks = buildTasks({ candidates, protect, states, includeClosed: true });

  const ordersByLocale = new Map<string, number>();
  for (const o of realOrders) {
    if (o.payment.status !== "paid") continue;
    const d = getLocalNow("Europe/Vienna", new Date(o.createdAt)).date;
    if (d < curFrom || d > curTo) continue;
    ordersByLocale.set(o.locale || "de", (ordersByLocale.get(o.locale || "de") ?? 0) + 1);
  }
  const legacyPages = mode === "csv" && imports[0] ? imports[0].pages.filter((p) => parsePageUrl(p.key).legacy).length : 0;

  return {
    today,
    range,
    mode,
    apiConfigured,
    meta,
    cfg,
    imports: imports.map((i) => ({
      id: i.id, importedAt: i.importedAt, from: i.from, to: i.to, compareOf: i.compareOf, fileNames: i.fileNames, filters: i.filters,
      counts: { queries: i.queries.length, pages: i.pages.length, countries: i.countries.length, devices: i.devices.length, dates: i.dates.length, queryPages: i.queryPages.length },
    })),
    cmp,
    valueWindow,
    keywords,
    snapshots,
    curve,
    candidates,
    tasks,
    quick: quickWins(candidates, cfg),
    changes: cmp ? rankingChanges(cmp, cfg) : null,
    tracking: keywordTracking(keywords, cmp, snapshots, curve),
    cannibal: cannibal && mode === "api" && cmp ? withTopPageFlips(cannibal, qpRows, cmp.current.from, cmp.current.to) : cannibal,
    landing: cmp ? landingPerformance(cmp.current, organicCurrent, sitemapPaths) : [],
    indexing: indexingOverview(sitemapList, (valueWindow ?? emptyWindow(today)).pages, snapshots, legacyPages),
    inspections: [...inspections].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 50),
    countries: cmp ? countryLanguageMatrix(cmp.current, ordersByLocale, locales) : null,
    organic: { current: organicCurrent, previous: organicPrevious, value: organicValue },
    adsWarning: adsTaggingWarning(realOrders, cfg.adsCampaignStart),
  };
}

function emptyWindow(today: string): SeoWindowData {
  return {
    from: today, to: today, source: "csv",
    totals: { clicks: 0, impressions: 0, ctr: 0, position: 0 },
    queries: new Map(), pages: new Map(), queryPages: null, countryPages: null, countries: new Map(),
  };
}

export type SeoModuleData = Awaited<ReturnType<typeof loadSeoModule>>;

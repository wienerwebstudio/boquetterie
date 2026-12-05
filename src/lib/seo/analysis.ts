/**
 * Analyses of the SEO module (docs/seo/SEO-MODUL.md §7): score candidates, quick wins, ranking
 * changes, keyword tracking, cannibalisation, landing page performance, indexing overview and
 * country × language. Pure – the data is loaded by src/lib/seo/load.ts.
 */
import type {
  SeoActionType, SeoComparison, SeoConfig, SeoInspection, SeoIntent, SeoManualSnapshot, SeoMetrics, SeoTrackedKeyword, SeoWindowData,
} from "@/lib/seo/types";
import { avgPosition, ctrOf } from "@/lib/seo/aggregate";
import { buildCtrCurve, expectedCtr, type CtrCurve } from "@/lib/seo/ctr-curve";
import { classifyIntent, isBrandQuery, queryLanguage } from "@/lib/seo/intent";
import { isLanguageVariant, normalizeQuery, pageIdentity, pageKind, pageLocale } from "@/lib/seo/normalize";
import { protectScore, scoreCandidate, type ScoreResult, type TargetStatus } from "@/lib/seo/score";
import type { OrganicMetrics } from "@/lib/seo/organic";
import type { PageType } from "@/components/analytics/event-props";

export interface QueryStats { clicks: number; impressions: number; ctr: number; position: number }
const stats = (m: SeoMetrics | undefined): QueryStats | null =>
  m && (m.impressions > 0 || m.clicks > 0) ? { clicks: m.clicks, impressions: m.impressions, ctr: ctrOf(m), position: avgPosition(m) } : null;

/** Page with the most impressions (then clicks) for a query; null without query×page data. */
export function primaryPage(window: SeoWindowData, query: string): string | null {
  const inner = window.queryPages?.get(query);
  if (!inner?.size) return null;
  return [...inner.entries()].sort((a, b) => b[1].impressions - a[1].impressions || b[1].clicks - a[1].clicks || (a[0] < b[0] ? -1 : 1))[0][0];
}

/** Own CTR curve from the non-brand queries of a window. */
export function curveFor(window: SeoWindowData, cfg: SeoConfig): CtrCurve {
  const rows = [...window.queries.entries()].filter(([q]) => !isBrandQuery(q, cfg)).map(([, m]) => m);
  return buildCtrCurve(rows, cfg.ctrPrior, cfg.ctrShrinkK);
}

/* ---------------- cannibalisation ---------------- */

export interface CannibalPage { path: string; clicks: number; impressions: number; position: number; share: number }
export interface CannibalIssue {
  query: string;
  impressions: number;
  kind: "cannibalisation" | "hreflang";
  pages: CannibalPage[];
  severity: number;
  /** Suggested primary URL: target of a tracked keyword, else most clicks, then best position. */
  primary: string;
  /** API mode only: how often the strongest page changed from one day with data to the next. */
  flips?: { switches: number; days: number };
}

/**
 * Day-to-day switches of the strongest URL per query ("Tageswechsel", API day rows only):
 * for each day with impressions, the page with the most impressions (then clicks, then path);
 * `switches` counts changes between consecutive such days within [from, to]. Pure.
 */
export function topPageFlips(rows: { date: string; a: string; b: string; clicks: number; impressions: number }[], from: string, to: string, queries?: Set<string>) {
  const best = new Map<string, Map<string, { path: string; impressions: number; clicks: number }>>();
  for (const r of rows) {
    if (r.date < from || r.date > to || r.impressions <= 0) continue;
    if (queries && !queries.has(r.a)) continue;
    const days = best.get(r.a) ?? new Map();
    const cur = days.get(r.date);
    if (!cur || r.impressions > cur.impressions || (r.impressions === cur.impressions && (r.clicks > cur.clicks || (r.clicks === cur.clicks && r.b < cur.path)))) {
      days.set(r.date, { path: r.b, impressions: r.impressions, clicks: r.clicks });
    }
    best.set(r.a, days);
  }
  const out = new Map<string, { switches: number; days: number }>();
  for (const [query, days] of best) {
    const ordered = [...days.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([, v]) => v.path);
    let switches = 0;
    for (let i = 1; i < ordered.length; i++) if (ordered[i] !== ordered[i - 1]) switches++;
    out.set(query, { switches, days: ordered.length });
  }
  return out;
}

/** Adds the day-to-day switches (API day rows of the same window) to cannibalisation issues. */
export function withTopPageFlips(issues: CannibalIssue[], rows: Parameters<typeof topPageFlips>[0], from: string, to: string): CannibalIssue[] {
  const flips = topPageFlips(rows, from, to, new Set(issues.map((i) => i.query)));
  return issues.map((i) => (flips.has(i.query) ? { ...i, flips: flips.get(i.query)! } : i));
}

export function cannibalisation(window: SeoWindowData, cfg: SeoConfig, keywords: SeoTrackedKeyword[] = []): CannibalIssue[] | null {
  if (!window.queryPages) return null;
  const targets = new Map(keywords.map((k) => [normalizeQuery(k.query), k.targetPath]));
  const out: CannibalIssue[] = [];
  for (const [query, inner] of window.queryPages) {
    if (isBrandQuery(query, cfg)) continue;
    const total = [...inner.values()].reduce((s, m) => s + m.impressions, 0);
    if (total <= 0) continue;
    const pages = [...inner.entries()]
      .map(([path, m]) => ({ path, clicks: m.clicks, impressions: m.impressions, position: avgPosition(m), share: m.impressions / total }))
      .filter((p) => p.share >= cfg.cannibalisation.minShare && p.impressions >= cfg.cannibalisation.minImpressions)
      .sort((a, b) => b.impressions - a.impressions);
    if (pages.length < 2) continue;
    const identities = new Set(pages.map((p) => pageIdentity(p.path)));
    const onlyVariants = identities.size === 1 && pages.every((p, i) => i === 0 || isLanguageVariant(pages[0].path, p.path));
    const target = targets.get(query);
    const byClicks = [...pages].sort((a, b) => b.clicks - a.clicks || a.position - b.position)[0];
    out.push({
      query,
      impressions: total,
      kind: onlyVariants ? "hreflang" : "cannibalisation",
      pages,
      severity: total * (1 - pages[0].share),
      primary: target && pages.some((p) => p.path === target) ? target : byClicks.path,
    });
  }
  return out.sort((a, b) => b.severity - a.severity);
}

/* ---------------- candidates (score + action) ---------------- */

export interface Candidate {
  query: string;
  intent: SeoIntent;
  /** Ranking page (query×page data), else the tracked keyword's target; null = unknown. */
  page: string | null;
  current: QueryStats;
  previous: QueryStats | null;
  target: TargetStatus;
  cannibalised: boolean;
  /** Action, null = only observe (no task). */
  action: SeoActionType | null;
  result: ScoreResult;
  expected: number;
}

export interface CandidateContext {
  cmp: SeoComparison;
  cfg: SeoConfig;
  curve: CtrCurve;
  keywords: SeoTrackedKeyword[];
  /** Normalised sitemap paths (= indexable pages); null when unknown. */
  sitemapPaths: Set<string> | null;
  inspections?: Map<string, SeoInspection>;
  /** Organic orders of the value period, with the GSC clicks of the same period. */
  organic: OrganicMetrics;
  valueWindow: SeoWindowData;
}

/** Fixed order (docs/seo/SEO-MODUL.md §8.1). */
export function suggestAction(c: { target: TargetStatus; cannibalised: boolean; intent: SeoIntent; position: number; ctr: number; expected: number }): SeoActionType | null {
  if (c.target === "noindex") return "indexability";
  if (c.cannibalised) return "cannibalisation";
  if (c.target === "wrong-language") return "language";
  if (c.target === "none" && (c.intent === "transactional" || c.intent === "commercial")) return "target-page";
  if (c.position <= 10 && c.ctr < 0.6 * c.expected) return "snippet";
  if (c.position <= 30) return "content-links";
  return null;
}

const notIndexed = (i: SeoInspection | undefined) => Boolean(i?.verdict && i.verdict !== "PASS");

export function targetStatusFor(page: string | null, kw: SeoTrackedKeyword | undefined, query: string, ctx: Pick<CandidateContext, "sitemapPaths" | "inspections">): TargetStatus {
  if (kw?.newPageNeeded) return "none";
  const check = kw?.targetPath ?? page;
  if (check && ctx.sitemapPaths && !ctx.sitemapPaths.has(check)) return "noindex";
  if (check && notIndexed(ctx.inspections?.get(check))) return "noindex";
  if (!page && !kw?.targetPath) return "unknown";
  const p = page ?? kw!.targetPath!;
  const lang = queryLanguage(query);
  if (lang && pageLocale(p) !== lang) return "wrong-language";
  if (kw?.targetPath && kw.targetPath === p) return "match";
  const kind: PageType = pageKind(p);
  return kind === "home" || kind === "other" ? "generic" : "match";
}

/** Site-wide organic value per click (gross profit / GSC clicks); null = no organic revenue → click mode. */
export function siteValuePerClick(organic: OrganicMetrics, valueWindow: SeoWindowData): number | null {
  const clicks = valueWindow.totals.clicks;
  return organic.profit > 0 && clicks > 0 ? organic.profit / clicks : null;
}

export function buildCandidates(ctx: CandidateContext): Candidate[] {
  const { cmp, cfg, curve } = ctx;
  const kws = new Map(ctx.keywords.map((k) => [normalizeQuery(k.query), k]));
  const cannibal = new Set((cannibalisation(cmp.current, cfg, ctx.keywords) ?? []).filter((c) => c.kind === "cannibalisation").map((c) => c.query));
  const siteValue = siteValuePerClick(ctx.organic, ctx.valueWindow);
  const out: Candidate[] = [];
  for (const [query, m] of cmp.current.queries) {
    if (m.impressions <= 0) continue;
    const kw = kws.get(query);
    const intent = kw?.intent ?? classifyIntent(query, cfg);
    if (intent === "brand") continue;
    const page = primaryPage(cmp.current, query) ?? kw?.targetPath ?? null;
    const cur = stats(m)!;
    const prev = stats(cmp.previous?.queries.get(query));
    const target = targetStatusFor(primaryPage(cmp.current, query), kw, query, ctx);
    const expected = expectedCtr(curve, cur.position);
    const cannibalised = cannibal.has(query);
    const action = suggestAction({ target, cannibalised, intent, position: cur.position, ctr: cur.ctr, expected });
    const result = scoreCandidate({
      impressions: cur.impressions, clicks: cur.clicks, position: cur.position,
      prevImpressions: cmp.previous ? prev?.impressions ?? 0 : null,
      prevPosition: cmp.previous ? prev?.position ?? 0 : null,
      intent, target, action: action ?? "content-links",
      pageProfit: page ? ctx.organic.byLanding.get(page)?.profit ?? 0 : 0,
      pageClicks: page ? ctx.valueWindow.pages.get(page)?.clicks ?? 0 : 0,
      siteValue,
    }, curve, cfg);
    if (!result) continue;
    out.push({ query, intent, page, current: cur, previous: prev, target, cannibalised, action, result, expected });
  }
  return out.sort((a, b) => b.result.score - a.result.score || b.result.ev - a.result.ev || (a.query < b.query ? -1 : 1));
}

export interface ProtectCandidate { page: string; clicks: number; prevClicks: number; revenue: number; ev: number; score: number; unit: "eur" | "clicks" }

/** Pages with organic revenue that lose clicks against the previous period. */
export function protectCandidates(ctx: Pick<CandidateContext, "cmp" | "cfg" | "organic" | "valueWindow">): ProtectCandidate[] {
  if (!ctx.cmp.previous) return [];
  const siteValue = siteValuePerClick(ctx.organic, ctx.valueWindow);
  const unit = siteValue === null ? "clicks" : "eur";
  const out: ProtectCandidate[] = [];
  for (const [page, b] of ctx.organic.byLanding) {
    if (b.revenue <= 0) continue;
    const cur = ctx.cmp.current.pages.get(page)?.clicks ?? 0;
    const prev = ctx.cmp.previous.pages.get(page)?.clicks ?? 0;
    if (cur >= prev) continue;
    const pageClicks = ctx.valueWindow.pages.get(page)?.clicks ?? 0;
    const value = siteValue === null ? 1 : (b.profit + ctx.cfg.valueShrinkK * siteValue) / (pageClicks + ctx.cfg.valueShrinkK);
    const { ev, score } = protectScore(cur, prev, value, unit, ctx.cfg);
    out.push({ page, clicks: cur, prevClicks: prev, revenue: b.revenue, ev, score, unit });
  }
  return out.sort((a, b) => b.score - a.score);
}

/* ---------------- quick wins, ranking changes, keyword tracking ---------------- */

export function quickWins(candidates: Candidate[], cfg: SeoConfig) {
  const { minPosition, maxPosition, minImpressions } = cfg.quickWin;
  const inWindow = candidates.filter((c) => c.current.position >= minPosition && c.current.position <= maxPosition && c.current.impressions >= minImpressions);
  const nearly = candidates.filter((c) => c.current.position > maxPosition && c.current.position <= maxPosition + 10 && c.current.impressions >= minImpressions);
  return { quickWins: inWindow, nearly };
}

export interface RankingChange { query: string; current: QueryStats | null; previous: QueryStats | null; delta: number }
export function rankingChanges(cmp: SeoComparison, cfg: SeoConfig, limit = 25) {
  const brand: RankingChange[] = [];
  const winners: RankingChange[] = [];
  const losers: RankingChange[] = [];
  const fresh: RankingChange[] = [];
  const lost: RankingChange[] = [];
  const prevQ = cmp.previous?.queries ?? new Map<string, SeoMetrics>();
  const keys = new Set([...cmp.current.queries.keys(), ...prevQ.keys()]);
  for (const q of keys) {
    const cur = stats(cmp.current.queries.get(q));
    const prev = stats(prevQ.get(q));
    const row: RankingChange = { query: q, current: cur, previous: prev, delta: cur && prev ? prev.position - cur.position : 0 };
    if (isBrandQuery(q, cfg)) { if (cur) brand.push(row); continue; }
    if (!cmp.previous) continue;
    const ci = cur?.impressions ?? 0;
    const pi = prev?.impressions ?? 0;
    if (ci >= 10 && pi >= 10) (row.delta > 0 ? winners : row.delta < 0 ? losers : []).push(row);
    else if (pi === 0 && ci > 0) fresh.push(row);
    else if (ci === 0 && pi >= 10) lost.push(row);
  }
  return {
    brand: brand.sort((a, b) => (b.current?.impressions ?? 0) - (a.current?.impressions ?? 0)).slice(0, limit),
    winners: winners.sort((a, b) => b.delta - a.delta).slice(0, limit),
    losers: losers.sort((a, b) => a.delta - b.delta).slice(0, limit),
    fresh: fresh.sort((a, b) => (b.current?.impressions ?? 0) - (a.current?.impressions ?? 0)).slice(0, limit),
    lost: lost.sort((a, b) => (b.previous?.impressions ?? 0) - (a.previous?.impressions ?? 0)).slice(0, limit),
  };
}

export interface KeywordRow {
  keyword: SeoTrackedKeyword;
  current: QueryStats | null;
  previous: QueryStats | null;
  expectedCtr: number | null;
  rankingPage: string | null;
  /** Target URL differs from the page with the most impressions. */
  mismatch: boolean;
  /** Latest owner value (snapshot). */
  ownerPosition: { date: string; position: number } | null;
}

export function keywordTracking(keywords: SeoTrackedKeyword[], cmp: SeoComparison | null, snapshots: SeoManualSnapshot[], curve: CtrCurve): KeywordRow[] {
  const snaps = [...snapshots].sort((a, b) => (a.date < b.date ? 1 : -1));
  return keywords.map((keyword) => {
    const q = normalizeQuery(keyword.query);
    const current = cmp ? stats(cmp.current.queries.get(q)) : null;
    const previous = cmp?.previous ? stats(cmp.previous.queries.get(q)) : null;
    const rankingPage = cmp ? primaryPage(cmp.current, q) : null;
    const snap = snaps.find((s) => s.positions?.some((p) => normalizeQuery(p.query) === q));
    const pos = snap?.positions?.find((p) => normalizeQuery(p.query) === q);
    return {
      keyword, current, previous,
      expectedCtr: current ? expectedCtr(curve, current.position) : null,
      rankingPage,
      mismatch: Boolean(keyword.targetPath && rankingPage && rankingPage !== keyword.targetPath),
      ownerPosition: snap && pos ? { date: snap.date, position: pos.position } : null,
    };
  });
}

/* ---------------- landing pages ---------------- */

export interface LandingRow {
  path: string;
  locale: string;
  kind: PageType;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  topQueries: { query: string; clicks: number; impressions: number }[];
  orders: number;
  revenue: number;
  profit: number;
  /** Revenue per GSC click ("Bestellungen pro Google-Klick" – no real conversion rate). */
  revenuePerClick: number | null;
  inSitemap: boolean | null;
}

export function landingPerformance(window: SeoWindowData, organic: OrganicMetrics, sitemapPaths: Set<string> | null, limit = 100): LandingRow[] {
  const top = new Map<string, { query: string; clicks: number; impressions: number }[]>();
  if (window.queryPages) {
    for (const [query, inner] of window.queryPages) {
      for (const [page, m] of inner) {
        const list = top.get(page) ?? [];
        list.push({ query, clicks: m.clicks, impressions: m.impressions });
        top.set(page, list);
      }
    }
  }
  const paths = new Set([...window.pages.keys(), ...[...organic.byLanding.keys()].filter((p) => p.startsWith("/"))]);
  const rows: LandingRow[] = [...paths].map((path) => {
    const m = window.pages.get(path);
    const o = organic.byLanding.get(path);
    const clicks = m?.clicks ?? 0;
    return {
      path,
      locale: pageLocale(path),
      kind: pageKind(path),
      clicks,
      impressions: m?.impressions ?? 0,
      ctr: m ? ctrOf(m) : 0,
      position: m ? avgPosition(m) : 0,
      topQueries: (top.get(path) ?? []).sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 3),
      orders: o?.orders ?? 0,
      revenue: o?.revenue ?? 0,
      profit: o?.profit ?? 0,
      revenuePerClick: clicks > 0 && o ? o.revenue / clicks : null,
      inSitemap: sitemapPaths ? sitemapPaths.has(path) : null,
    };
  });
  return rows.sort((a, b) => b.revenue - a.revenue || b.clicks - a.clicks || b.impressions - a.impressions).slice(0, limit);
}

/* ---------------- indexing overview ---------------- */

export interface IndexingCell { locale: string; kind: PageType; sitemap: number; withImpressions: number }
export interface IndexingOverview {
  sitemap: number;
  visible: number;
  both: number;
  sitemapOnly: number;
  gscOnly: { path: string; impressions: number; clicks: number }[];
  gscOnlyCount: number;
  legacy: number;
  cells: IndexingCell[];
  snapshots: SeoManualSnapshot[];
}

/**
 * S = sitemap URLs, G = pages with ≥ 1 impression. S∩G "sicher indexiert", S\G "unklar",
 * G\S "sichtbar, aber nicht in der Sitemap". No index API involved.
 */
export function indexingOverview(sitemapPaths: string[], pages: Map<string, SeoMetrics>, snapshots: SeoManualSnapshot[], legacy = 0): IndexingOverview {
  const s = new Set(sitemapPaths);
  const g = new Set([...pages.entries()].filter(([, m]) => m.impressions > 0).map(([p]) => p));
  const both = [...s].filter((p) => g.has(p)).length;
  const gscOnly = [...g].filter((p) => !s.has(p)).map((path) => ({ path, impressions: pages.get(path)!.impressions, clicks: pages.get(path)!.clicks }))
    .sort((a, b) => b.impressions - a.impressions);
  const cells = new Map<string, IndexingCell>();
  for (const p of s) {
    const locale = pageLocale(p);
    const kind = pageKind(p);
    const key = `${locale}|${kind}`;
    const c = cells.get(key) ?? { locale, kind, sitemap: 0, withImpressions: 0 };
    c.sitemap += 1;
    if (g.has(p)) c.withImpressions += 1;
    cells.set(key, c);
  }
  return {
    sitemap: s.size,
    visible: g.size,
    both,
    sitemapOnly: s.size - both,
    gscOnly: gscOnly.slice(0, 50),
    gscOnlyCount: gscOnly.length,
    legacy,
    cells: [...cells.values()].sort((a, b) => (a.locale === b.locale ? (a.kind < b.kind ? -1 : 1) : a.locale === "de" ? -1 : b.locale === "de" ? 1 : a.locale < b.locale ? -1 : 1)),
    snapshots: [...snapshots].sort((a, b) => (a.date < b.date ? 1 : -1)),
  };
}

/* ---------------- countries × language ---------------- */

/** Country (ISO-3) → shop language that fits it; used only for hints. */
export const COUNTRY_LOCALE: Record<string, string> = {
  AUT: "de", DEU: "de", CHE: "de", LIE: "de",
  GBR: "en", USA: "en", IRL: "en", CAN: "en", AUS: "en", NZL: "en",
  TUR: "tr", POL: "pl", ROU: "ro", MDA: "ro", HUN: "hu", UKR: "uk", RUS: "ru", BLR: "ru", BGR: "bg", IRN: "fa", AFG: "fa",
  SVK: "sk", ITA: "it", FRA: "fr", ESP: "es", ALB: "sq", XKX: "sq", SWE: "sv", NOR: "no", DNK: "da", FIN: "fi", NLD: "nl", BEL: "nl",
  CZE: "cs", SVN: "sl", BIH: "bks", HRV: "bks", SRB: "bks", MNE: "bks",
  SAU: "ar", ARE: "ar", EGY: "ar", JOR: "ar", IRQ: "ar", SYR: "ar", LBN: "ar", KWT: "ar", QAT: "ar",
};

export interface CountryRow { country: string; clicks: number; impressions: number; position: number; byLocale: Record<string, { clicks: number; impressions: number }> }
export interface CountryHint { kind: "wrong-language" | "no-clicks" | "orders-no-impressions"; text: string }

export function countryLanguageMatrix(window: SeoWindowData, ordersByLocale: Map<string, number>, liveLocales: readonly string[]) {
  const rows: CountryRow[] = [];
  const localeTotals = new Map<string, { clicks: number; impressions: number }>();
  const hints: CountryHint[] = [];
  if (window.countryPages) {
    for (const [country, inner] of window.countryPages) {
      const byLocale: CountryRow["byLocale"] = {};
      const total = { clicks: 0, impressions: 0, posWeighted: 0 };
      for (const [page, m] of inner) {
        const l = pageLocale(page);
        const b = (byLocale[l] ??= { clicks: 0, impressions: 0 });
        b.clicks += m.clicks; b.impressions += m.impressions;
        total.clicks += m.clicks; total.impressions += m.impressions; total.posWeighted += m.posWeighted;
        const t = localeTotals.get(l) ?? { clicks: 0, impressions: 0 };
        t.clicks += m.clicks; t.impressions += m.impressions;
        localeTotals.set(l, t);
      }
      rows.push({ country, clicks: total.clicks, impressions: total.impressions, position: avgPosition(total), byLocale });
      const fit = COUNTRY_LOCALE[country];
      const de = byLocale.de?.impressions ?? 0;
      if (fit && fit !== "de" && liveLocales.includes(fit) && total.impressions >= 20 && de / total.impressions > 0.5) {
        hints.push({ kind: "wrong-language", text: `${country}: ${Math.round((de / total.impressions) * 100)} % der Impressionen auf deutschen Seiten, obwohl die Sprachversion „${fit}“ live ist – hreflang/Sprachversion prüfen.` });
      }
    }
    for (const [l, t] of localeTotals) {
      if (t.impressions >= 50 && t.clicks === 0) hints.push({ kind: "no-clicks", text: `Sprachversion „${l}“: ${t.impressions} Impressionen, aber 0 Klicks – Title/Description in dieser Sprache prüfen.` });
    }
  } else {
    for (const [country, m] of window.countries) rows.push({ country, clicks: m.clicks, impressions: m.impressions, position: avgPosition(m), byLocale: {} });
  }
  if (window.countryPages || window.pages.size) {
    const pageLocales = new Map<string, number>();
    for (const [p, m] of window.pages) pageLocales.set(pageLocale(p), (pageLocales.get(pageLocale(p)) ?? 0) + m.impressions);
    for (const [l, n] of ordersByLocale) {
      if (n > 0 && !(pageLocales.get(l) ?? 0)) hints.push({ kind: "orders-no-impressions", text: `Sprache „${l}“: ${n} bezahlte Bestellungen, aber keine organischen Impressionen – die Nachfrage kommt aus anderen Kanälen.` });
    }
  }
  return { rows: rows.sort((a, b) => b.impressions - a.impressions), hints, combined: Boolean(window.countryPages) };
}

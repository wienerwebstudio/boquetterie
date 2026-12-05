import { describe, expect, it } from "vitest";
import { DEFAULT_SEO_CONFIG, SEED_KEYWORDS, SEED_SNAPSHOT } from "@/lib/seo/config";
import { avgPosition, buildWindow, windowRanges } from "@/lib/seo/aggregate";
import {
  buildCandidates, cannibalisation, countryLanguageMatrix, curveFor, indexingOverview, keywordTracking, landingPerformance, quickWins, rankingChanges,
  suggestAction, targetStatusFor, topPageFlips, withTopPageFlips,
} from "@/lib/seo/analysis";
import { organicMetrics } from "@/lib/seo/organic";
import type { DayRow } from "@/lib/seo/shards";
import type { SeoComparison, SeoDailyTotal } from "@/lib/seo/types";

const cfg = DEFAULT_SEO_CONFIG;
const row = (date: string, a: string, b: string, clicks: number, impressions: number, position: number): DayRow => ({ date, a, b, clicks, impressions, position });

// Two 28-day windows ending 2026-12-01 (current 11-04…12-01, previous 10-07…11-03).
const r = windowRanges("2026-12-01", 28);
const qp: DayRow[] = [
  // Quick win, English, ranks with /en.
  row("2026-11-20", "flower delivery vienna austria", "/en", 1, 200, 20),
  row("2026-11-21", "flower delivery vienna austria", "/en", 1, 100, 26),
  row("2026-10-20", "flower delivery vienna austria", "/en", 0, 100, 30),
  // Cannibalisation: / and /blumenversand-wien.
  row("2026-11-20", "blumenversand wien", "/", 0, 60, 66),
  row("2026-11-20", "blumenversand wien", "/blumenversand-wien", 1, 40, 60),
  // Language variants only → hreflang.
  row("2026-11-20", "rosen wien", "/blumen/rosen", 2, 60, 9),
  row("2026-11-20", "rosen wien", "/en/flowers/rosen", 0, 30, 12),
  // Brand.
  row("2026-11-20", "blumora", "/", 10, 40, 1),
  // Winner / loser / lost.
  row("2026-11-22", "blumen heute liefern wien", "/blumen-heute-liefern-wien", 1, 50, 9),
  row("2026-10-22", "blumen heute liefern wien", "/blumen-heute-liefern-wien", 0, 50, 15),
  row("2026-10-22", "trauerkranz wien", "/blumen/trauer", 0, 20, 30),
  // Not in the sitemap (noindex target).
  row("2026-11-23", "blumenabo wien", "/blumen-abo", 0, 35, 13.8),
];
const cp: DayRow[] = [
  row("2026-11-20", "AUT", "/", 5, 100, 20),
  row("2026-11-20", "AUT", "/en", 1, 50, 20),
  row("2026-11-20", "TUR", "/", 0, 40, 30),
  row("2026-11-20", "TUR", "/tr", 0, 10, 30),
  row("2026-11-20", "GBR", "/en", 1, 60, 22),
];
const daily: SeoDailyTotal[] = [{ date: "2026-11-20", clicks: 20, impressions: 1000, position: 25 }, { date: "2026-10-20", clicks: 5, impressions: 300, position: 30 }];

const cmp: SeoComparison = { current: buildWindow(qp, cp, daily, r.from, r.to), previous: buildWindow(qp, cp, daily, r.prevFrom, r.prevTo), days: 28 };
const sitemap = new Set(["/", "/en", "/blumenversand-wien", "/blumen/rosen", "/en/flowers/rosen", "/blumen-heute-liefern-wien", "/blumen/trauer", "/tr"]);

describe("aggregation", () => {
  it("windows are equally long and adjacent", () => {
    expect(r).toEqual({ from: "2026-11-04", to: "2026-12-01", prevFrom: "2026-10-07", prevTo: "2026-11-03" });
  });

  it("weights positions by impressions and takes totals from the daily rows", () => {
    expect(avgPosition(cmp.current.queries.get("flower delivery vienna austria")!)).toBeCloseTo((200 * 20 + 100 * 26) / 300);
    expect(cmp.current.totals).toMatchObject({ clicks: 20, impressions: 1000, position: 25 });
    expect(cmp.previous!.totals.impressions).toBe(300);
    expect(cmp.current.pages.get("/en")?.impressions).toBe(110); // from country×page
  });
});

describe("cannibalisation", () => {
  it("finds two own URLs, separates language variants and prefers the target URL", () => {
    const issues = cannibalisation(cmp.current, cfg, SEED_KEYWORDS)!;
    const bv = issues.find((i) => i.query === "blumenversand wien")!;
    expect(bv.kind).toBe("cannibalisation");
    expect(bv.pages.map((p) => p.path)).toEqual(["/", "/blumenversand-wien"]);
    expect(bv.primary).toBe("/blumenversand-wien"); // target URL of the tracked keyword
    expect(bv.severity).toBeCloseTo(100 * (1 - 0.6));
    expect(issues.find((i) => i.query === "rosen wien")?.kind).toBe("hreflang");
    expect(issues.some((i) => i.query === "blumora")).toBe(false);
  });

  it("is null without query×page data", () => {
    expect(cannibalisation({ ...cmp.current, queryPages: null }, cfg)).toBeNull();
  });

  it("respects the share and impression thresholds", () => {
    expect(cannibalisation(cmp.current, { ...cfg, cannibalisation: { minShare: 0.5, minImpressions: 10 } })!.some((i) => i.query === "blumenversand wien")).toBe(false);
  });

  it("counts day-to-day switches of the strongest URL (API day rows, window only)", () => {
    const rows: DayRow[] = [
      row("2026-11-01", "blumenversand wien", "/", 0, 50, 60), // before the window
      row("2026-11-10", "blumenversand wien", "/", 0, 10, 60),
      row("2026-11-10", "blumenversand wien", "/blumenversand-wien", 0, 4, 70),
      row("2026-11-11", "blumenversand wien", "/blumenversand-wien", 0, 8, 65),
      row("2026-11-11", "blumenversand wien", "/", 0, 3, 66),
      row("2026-11-13", "blumenversand wien", "/blumenversand-wien", 1, 6, 64), // gap day 12 is skipped
      row("2026-11-14", "blumenversand wien", "/", 0, 5, 66),
      row("2026-11-14", "blumenversand wien", "/blumenversand-wien", 1, 5, 64), // tie → more clicks wins
      row("2026-11-15", "blumenversand wien", "/", 0, 0, 0), // no impressions → ignored
      row("2026-11-10", "rosen wien", "/blumen/rosen", 0, 9, 30),
    ];
    const flips = topPageFlips(rows, r.from, r.to);
    expect(flips.get("blumenversand wien")).toEqual({ switches: 1, days: 4 });
    expect(flips.get("rosen wien")).toEqual({ switches: 0, days: 1 });
    expect(topPageFlips(rows, r.from, r.to, new Set(["rosen wien"])).has("blumenversand wien")).toBe(false);

    const issues = withTopPageFlips(cannibalisation(cmp.current, cfg, SEED_KEYWORDS)!, rows, r.from, r.to);
    expect(issues.find((i) => i.query === "blumenversand wien")?.flips).toEqual({ switches: 1, days: 4 });
    expect(issues.find((i) => i.query === "rosen wien")?.flips).toEqual({ switches: 0, days: 1 });
  });
});

describe("candidates, actions, quick wins", () => {
  const organic = organicMetrics([], r.from, r.to);
  const ctx = { cmp, cfg, curve: curveFor(cmp.current, cfg), keywords: SEED_KEYWORDS, sitemapPaths: sitemap, organic, valueWindow: cmp.current };
  const cands = buildCandidates(ctx);
  const by = (q: string) => cands.find((c) => c.query === q)!;

  it("never scores brand queries", () => {
    expect(cands.some((c) => c.query === "blumora")).toBe(false);
  });

  it("chooses the action in the fixed order", () => {
    expect(by("blumenabo wien").target).toBe("noindex");
    expect(by("blumenabo wien").action).toBe("indexability");
    expect(by("blumenversand wien").action).toBe("cannibalisation");
    expect(by("flower delivery vienna austria").action).toBe("content-links");
    expect(by("flower delivery vienna austria").result.unit).toBe("clicks"); // no organic revenue yet
    expect(suggestAction({ target: "match", cannibalised: false, intent: "transactional", position: 4, ctr: 0.01, expected: 0.08 })).toBe("snippet");
    expect(suggestAction({ target: "none", cannibalised: false, intent: "transactional", position: 40, ctr: 0, expected: 0.01 })).toBe("target-page");
    expect(suggestAction({ target: "wrong-language", cannibalised: false, intent: "transactional", position: 15, ctr: 0, expected: 0.01 })).toBe("language");
    expect(suggestAction({ target: "match", cannibalised: false, intent: "commercial", position: 45, ctr: 0, expected: 0.01 })).toBeNull();
  });

  it("target status: query language vs page language, generic home page", () => {
    expect(targetStatusFor("/", undefined, "flower delivery vienna", { sitemapPaths: sitemap })).toBe("wrong-language");
    expect(targetStatusFor("/", undefined, "blumen wien", { sitemapPaths: sitemap })).toBe("generic");
    expect(targetStatusFor(null, undefined, "x", { sitemapPaths: sitemap })).toBe("unknown");
    expect(targetStatusFor("/blumen/trauer", undefined, "trauerkranz wien", { sitemapPaths: sitemap })).toBe("match");
  });

  it("quick wins: position window and minimum impressions", () => {
    const q = quickWins(cands, cfg);
    expect(q.quickWins.map((c) => c.query)).toContain("flower delivery vienna austria");
    expect(q.quickWins.map((c) => c.query)).toContain("blumenabo wien");
    expect(q.quickWins.map((c) => c.query)).not.toContain("blumenversand wien");
    const strict = quickWins(cands, { ...cfg, quickWin: { minPosition: 8, maxPosition: 30, minImpressions: 1000 } });
    expect(strict.quickWins).toHaveLength(0);
  });
});

describe("ranking changes and keyword tracking", () => {
  it("splits winners, losers, new, lost and brand", () => {
    const ch = rankingChanges(cmp, cfg);
    expect(ch.winners.map((w) => w.query)).toContain("blumen heute liefern wien");
    expect(ch.winners.find((w) => w.query === "blumen heute liefern wien")!.delta).toBeCloseTo(6);
    expect(ch.fresh.map((w) => w.query)).toContain("blumenabo wien");
    expect(ch.lost.map((w) => w.query)).toEqual(["trauerkranz wien"]);
    expect(ch.brand.map((w) => w.query)).toEqual(["blumora"]);
    expect([...ch.winners, ...ch.losers, ...ch.fresh, ...ch.lost].some((w) => w.query === "blumora")).toBe(false);
  });

  it("shows target vs ranking URL and the owner value", () => {
    const rows = keywordTracking(SEED_KEYWORDS, cmp, [SEED_SNAPSHOT], curveFor(cmp.current, cfg));
    const bv = rows.find((x) => x.keyword.query === "blumenversand wien")!;
    expect(bv.rankingPage).toBe("/");
    expect(bv.mismatch).toBe(true);
    expect(bv.ownerPosition).toEqual({ date: "2026-12-03", position: 66.3 });
    const none = keywordTracking(SEED_KEYWORDS, null, [SEED_SNAPSHOT], curveFor(cmp.current, cfg));
    expect(none[0].current).toBeNull();
    expect(none[0].ownerPosition?.position).toBe(24.4);
  });
});

describe("landing pages, indexing, countries", () => {
  it("joins organic orders and GSC clicks per page", () => {
    const organic = organicMetrics([], r.from, r.to);
    organic.byLanding.set("/en", { orders: 1, revenue: 80, profit: 30 });
    const rows = landingPerformance(cmp.current, organic, sitemap);
    expect(rows[0]).toMatchObject({ path: "/en", orders: 1, revenue: 80, clicks: 2, inSitemap: true });
    expect(rows[0].revenuePerClick).toBe(40);
  });

  it("buckets sitemap ∩ visible, sitemap only and visible only", () => {
    const ix = indexingOverview([...sitemap], cmp.current.pages, [SEED_SNAPSHOT]);
    expect(ix.sitemap).toBe(8);
    expect(ix.both).toBe(3); // "/", "/en", "/tr" have impressions (country×page)
    expect(ix.sitemapOnly).toBe(5);
    expect(ix.gscOnlyCount).toBe(0);
    const extra = new Map(cmp.current.pages);
    extra.set("/en/send-flowers-vienna", { clicks: 0, impressions: 12, posWeighted: 300 });
    expect(indexingOverview([...sitemap], extra, []).gscOnly.map((p) => p.path)).toEqual(["/en/send-flowers-vienna"]);
    expect(ix.cells.find((c) => c.locale === "de" && c.kind === "home")).toEqual({ locale: "de", kind: "home", sitemap: 1, withImpressions: 1 });
  });

  it("hints when a country lands mostly on German pages although its language is live", () => {
    const m = countryLanguageMatrix(cmp.current, new Map([["ro", 2]]), ["de", "en", "tr", "ro"]);
    expect(m.combined).toBe(true);
    expect(m.hints.some((h) => h.kind === "wrong-language" && h.text.startsWith("TUR"))).toBe(true);
    expect(m.hints.some((h) => h.kind === "orders-no-impressions" && h.text.includes("„ro“"))).toBe(true);
    expect(m.rows[0].country).toBe("AUT");
  });
});

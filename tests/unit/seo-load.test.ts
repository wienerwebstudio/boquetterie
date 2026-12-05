import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@/types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({ redirect: () => { throw new Error("redirect"); } }));

/* The admin page loader end to end, with in-memory documents (cms.ts mocked) and a fixed sitemap. */
const docs = new Map<string, unknown>();
let orders: Order[] = [];
vi.mock("@/lib/cms", () => ({
  getSettings: async () => ({ timezone: "Europe/Vienna" }),
  getSeoConfigDoc: async () => docs.get("seo-config") ?? null,
  getSeoKeywords: async () => (await import("@/lib/seo/config")).SEED_KEYWORDS,
  getSeoManualSnapshots: async () => [(await import("@/lib/seo/config")).SEED_SNAPSHOT],
  getSeoCsvImports: async () => docs.get("seo-csv-imports") ?? [],
  getSeoTaskStates: async () => [],
  getSeoGscMeta: async () => docs.get("seo-gsc-meta") ?? {},
  getSeoGscDaily: async () => docs.get("seo-gsc-daily") ?? [],
  getSeoInspections: async () => [],
  getSeoShard: async (kind: string, month: string) => docs.get(`seo-gsc-${kind}-${month}`) ?? null,
  getOrders: async () => orders,
}));
vi.mock("@/lib/sitemap-data", () => ({ loadSitemapData: async () => ({ siteUrl: "https://blumora.at" }) }));
vi.mock("@/lib/sitemap-entries", () => ({
  buildSitemapEntries: () => ["/", "/en", "/blumenversand-wien", "/blumen", "/en/same-day-flower-delivery-vienna"].map((p) => ({ url: `https://blumora.at${p === "/" ? "" : p}` })),
}));
vi.mock("@/lib/geo/audit-data", () => ({ loadGeoReport: async () => { throw new Error("not used"); } }));

const { loadSeoModule } = await import("@/lib/seo/load");
const { buildCsvImport } = await import("@/lib/seo/csv-import");
const tabs = await import("@/components/admin/seo/tabs");
const { encodeShard } = await import("@/lib/seo/shards");

beforeEach(() => {
  docs.clear();
  orders = [];
});

describe("loadSeoModule", () => {
  it("works with no data at all (fresh install): owner keywords, no tasks", async () => {
    const d = await loadSeoModule(28);
    expect(d.mode).toBe("none");
    expect(d.apiConfigured).toBe(false);
    expect(d.tasks).toEqual([]);
    expect(d.tracking).toHaveLength(8);
    expect(d.tracking.find((t) => t.keyword.query === "blumenabo wien")?.ownerPosition?.position).toBe(13.8);
    expect(d.indexing.sitemap).toBe(5);
    for (const Tab of [tabs.TasksTab, tabs.QueriesTab, tabs.QuickWinsTab, tabs.PagesTab, tabs.CannibalTab, tabs.CountriesTab, tabs.IndexingTab, tabs.RevenueTab, tabs.DataTab]) {
      expect(renderToStaticMarkup(createElement(Tab, { d, status: "offen" }))).toBeTruthy();
    }
  });

  it("builds tasks from a CSV import and renders every tab", async () => {
    const r = buildCsvImport({
      id: "imp-1", importedAt: "2026-12-05T10:00:00Z", page: undefined,
      files: [
        { name: "Queries.csv", text: "Top queries,Clicks,Impressions,CTR,Position\nflower delivery vienna austria,1,300,0.33%,24.4\nblumenabo wien,0,40,0%,13.8\nblumora,12,40,30%,1.2\n" },
        { name: "Pages.csv", text: "Top pages,Clicks,Impressions,CTR,Position\nhttps://blumora.at/en,1,320,0.31%,24\nhttps://blumora.at/blumen-abo,0,40,0%,13.8\n" },
        { name: "Countries.csv", text: "Country,Clicks,Impressions,CTR,Position\nAustria,10,200,5%,20\nGermany,2,100,2%,30\n" },
        { name: "Dates.csv", text: "Date,Clicks,Impressions,CTR,Position\n2026-11-06,5,150,3.3%,20\n2026-12-03,8,230,3.5%,18\n" },
      ],
    });
    docs.set("seo-csv-imports", r.imports);
    orders = [{
      id: "BQ-1", createdAt: "2026-11-20T10:00:00Z", payment: { status: "paid", provider: "stripe", method: "card" },
      totals: { total: 90 }, lines: [], analytics: { channel: "google", landing: "/en" }, locale: "en",
    } as unknown as Order];
    const d = await loadSeoModule(28);
    expect(d.mode).toBe("csv");
    expect(d.organic.current.orders).toBe(1);
    expect(d.candidates.some((c) => c.query === "blumora")).toBe(false);
    const abo = d.tasks.find((t) => t.type === "indexability");
    expect(abo?.page).toBe("/blumen-abo"); // target of the owner keyword, not in the sitemap
    expect(d.tasks.find((t) => t.page === "/en")?.type).toBe("content-links");
    expect(d.landing[0]).toMatchObject({ path: "/en", orders: 1, revenue: 90 });
    for (const Tab of [tabs.TasksTab, tabs.QueriesTab, tabs.QuickWinsTab, tabs.PagesTab, tabs.CannibalTab, tabs.CountriesTab, tabs.IndexingTab, tabs.RevenueTab, tabs.DataTab]) {
      const html = renderToStaticMarkup(createElement(Tab, { d, status: "alle" }));
      expect(html).not.toContain("undefined");
    }
    expect(renderToStaticMarkup(createElement(tabs.CannibalTab, { d }))).toContain("Suchanfrage × Seite");
  });

  it("API mode: day windows from the shards, cannibalisation with day-to-day switches", async () => {
    const day = (date: string, a: string, b: string, clicks: number, impressions: number, position: number) => ({ date, a, b, clicks, impressions, position });
    const qp = [
      day("2026-11-20", "blumenversand wien", "/", 0, 30, 66),
      day("2026-11-20", "blumenversand wien", "/blumenversand-wien", 0, 10, 70),
      day("2026-11-21", "blumenversand wien", "/blumenversand-wien", 1, 25, 60),
      day("2026-11-21", "blumenversand wien", "/", 0, 10, 68),
      day("2026-11-22", "blumenversand wien", "/", 0, 20, 66),
      day("2026-11-22", "flower delivery vienna austria", "/en", 1, 200, 24),
    ];
    const cp = [day("2026-11-22", "AUT", "/en", 1, 200, 24), day("2026-11-21", "AUT", "/", 1, 75, 64)];
    docs.set("seo-gsc-qp-2026-11", encodeShard("qp", "2026-11", qp, "2026-12-04T06:41:00Z"));
    docs.set("seo-gsc-cp-2026-11", encodeShard("cp", "2026-11", cp, "2026-12-04T06:41:00Z"));
    docs.set("seo-gsc-daily", [
      { date: "2026-11-20", clicks: 0, impressions: 40, position: 67 },
      { date: "2026-11-21", clicks: 1, impressions: 35, position: 62 },
      { date: "2026-11-22", clicks: 1, impressions: 220, position: 28 },
      { date: "2026-12-01", clicks: 0, impressions: 0, position: 0 },
    ]);
    docs.set("seo-gsc-meta", { lastFinalDate: "2026-12-01", lastSyncAt: "2026-12-04T06:41:00Z", siteUrl: "sc-domain:blumora.at" });
    const d = await loadSeoModule(28);
    expect(d.mode).toBe("api");
    const bv = d.cannibal?.find((c) => c.query === "blumenversand wien");
    expect(bv?.pages.map((p) => p.path)).toEqual(["/", "/blumenversand-wien"]);
    expect(bv?.flips).toEqual({ switches: 2, days: 3 });
    const html = renderToStaticMarkup(createElement(tabs.CannibalTab, { d }));
    expect(html).toContain("Tageswechsel");
    expect(html).toContain("2 an 3 Tagen");
    for (const Tab of [tabs.TasksTab, tabs.QueriesTab, tabs.QuickWinsTab, tabs.PagesTab, tabs.CountriesTab, tabs.IndexingTab, tabs.RevenueTab, tabs.DataTab]) {
      expect(renderToStaticMarkup(createElement(Tab, { d, status: "alle" }))).not.toContain("undefined");
    }
  });
});

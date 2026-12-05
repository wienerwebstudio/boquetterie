import { describe, expect, it } from "vitest";
import type { Order } from "@/types";
import { adsTaggingWarning, isOrganicSearch, organicMetrics } from "@/lib/seo/organic";

type Line = Order["lines"][number];
const line = (over: Partial<Line> = {}): Line => ({ productId: "amour", productName: "Amour", sizeLabel: "M", quantity: 1, unitPrice: 100, extras: [], floristBudget: 40, ...over } as Line);
let n = 0;
const order = (over: Partial<Order> = {}): Order => ({
  id: `BQ-S${++n}`, token: "t", createdAt: "2026-11-20T10:00:00.000Z", status: "paid", history: [],
  recipient: { zip: "1040" } as Order["recipient"],
  delivery: { date: "2026-11-21", zoneId: "z1", zoneName: "Zone 1", fee: 0 },
  customer: { firstName: "A", lastName: "B", email: `s${n}@example.com`, phone: "1" },
  lines: [line()],
  totals: { subtotal: 100, extras: 0, delivery: 0, discount: 0, total: 100 },
  payment: { method: "card", status: "paid", provider: "stripe" },
  analytics: { channel: "google", landing: "/en" },
  ...over,
});

describe("isOrganicSearch", () => {
  it("counts Google, Bing and other search engines, not Ads, social or AI", () => {
    expect(isOrganicSearch({ channel: "google" })).toBe(true);
    expect(isOrganicSearch({ channel: "bing" })).toBe(true);
    expect(isOrganicSearch({ channel: "referral", referrerDomain: "duckduckgo.com" })).toBe(true);
    expect(isOrganicSearch({ channel: "referral", referrerDomain: "www.ecosia.org" })).toBe(true);
    expect(isOrganicSearch({ channel: "referral", referrerDomain: "yandex.com.tr" })).toBe(true);
    expect(isOrganicSearch({ channel: "referral", referrerDomain: "search.brave.com" })).toBe(true);
    expect(isOrganicSearch({ channel: "referral", referrerDomain: "example.com" })).toBe(false);
    expect(isOrganicSearch({ channel: "google_ads" })).toBe(false);
    expect(isOrganicSearch({ channel: "instagram" })).toBe(false);
    expect(isOrganicSearch({ channel: "chatgpt" })).toBe(false);
    expect(isOrganicSearch(undefined)).toBe(false);
  });
});

describe("organicMetrics", () => {
  it("paid, non-test orders in the period; partial refunds; gross profit; join per landing page", () => {
    const orders = [
      order({ deliveryCost: 10 }), // profit 100 − 40 − 10 = 50
      order({ analytics: { channel: "referral", referrerDomain: "duckduckgo.com", landing: "https://blumora.at/de/blumen/" }, payment: { method: "card", status: "paid", provider: "stripe", refundedAmount: 20 }, locale: "de" }),
      order({ payment: { method: "card", status: "paid", provider: "mock" } }), // test payment
      order({ payment: { method: "card", status: "failed", provider: "stripe" } }),
      order({ analytics: { channel: "instagram", landing: "/" } }),
      order({ createdAt: "2026-10-01T10:00:00.000Z" }), // outside
    ];
    const m = organicMetrics(orders, "2026-11-01", "2026-11-30");
    expect(m.orders).toBe(2);
    expect(m.revenue).toBe(180);
    expect(m.profit).toBe(50 + 80 - 40);
    expect(m.profitBasis).toBe("rohertrag");
    expect(m.byLanding.get("/en")).toEqual({ orders: 1, revenue: 100, profit: 50 });
    expect(m.byLanding.get("/blumen")).toEqual({ orders: 1, revenue: 80, profit: 40 });
    expect(m.byLocale.get("de")?.orders).toBe(2);
    expect(m.totalOrders).toBe(3);
    expect(m.totalRevenue).toBe(280);
  });

  it("falls back to revenue × margin for orders without complete costs", () => {
    const orders = [
      order({ analytics: { channel: "instagram" } }), // complete: margin 60 %
      order({ lines: [line({ floristBudget: undefined })] }),
    ];
    const m = organicMetrics(orders, "2026-11-01", "2026-11-30");
    expect(m.profit).toBe(60);
    expect(m.profitBasis).toBe("umsatz-marge");
    expect(organicMetrics(orders, "2026-11-01", "2026-11-30", { useGrossProfit: false }).profit).toBe(100);
  });

  it("warns when Google orders arrive after the Ads start but none from Ads", () => {
    const after = { createdAt: "2026-12-04T10:00:00.000Z" };
    expect(adsTaggingWarning([order(after)], "2026-12-03")).toEqual({ googleOrders: 1, adsOrders: 0 });
    expect(adsTaggingWarning([order(after), order({ ...after, analytics: { channel: "google_ads" } })], "2026-12-03")).toBeNull();
    expect(adsTaggingWarning([order()], "2026-12-03")).toBeNull();
  });
});

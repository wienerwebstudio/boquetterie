/**
 * Organic search orders, revenue and gross profit per landing page and language (docs/seo/SEO-MODUL.md §7.8).
 * Read-only on `order.analytics` (src/lib/attribution.ts stays unchanged). Pure.
 *
 * Limits (explained in the admin): Google Maps / business profile visits count as `google`;
 * Google Ads clicks without gclid (auto-tagging off) would count as organic.
 */
import type { Order, OrderAnalytics } from "@/types";
import { getLocalNow } from "@/lib/delivery";
import { isTestOrder } from "@/lib/analytics-dashboard";
import { orderCost } from "@/lib/order-metrics";
import { normalizePagePath } from "@/lib/seo/normalize";

const TZ = "Europe/Vienna";

/** Search engines that classifyChannel files under "referral" today. */
export const OTHER_SEARCH_ENGINES = [
  "duckduckgo.com", "ecosia.org", "search.yahoo.com", "yahoo.com", "startpage.com", "qwant.com", "search.brave.com",
  "seznam.cz", "baidu.com", "naver.com", "yandex.ru", "yandex.com", "yandex.com.tr", "yandex.ua", "yandex.by", "yandex.kz",
];

const hostMatches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

export function isSearchEngineDomain(domain: string | undefined): boolean {
  const host = (domain ?? "").toLowerCase().replace(/^www\./, "");
  if (!host) return false;
  if (/(^|\.)yandex\.[a-z.]+$/.test(host)) return true;
  return OTHER_SEARCH_ENGINES.some((d) => hostMatches(host, d));
}

/** Google / Bing organic, or a referral from another search engine. Ads, AI assistants, social … are not. */
export function isOrganicSearch(a: Pick<OrderAnalytics, "channel" | "referrerDomain"> | undefined): boolean {
  if (!a) return false;
  if (a.channel === "google" || a.channel === "bing") return true;
  return a.channel === "referral" && isSearchEngineDomain(a.referrerDomain);
}

const localDate = (iso: string) => getLocalNow(TZ, new Date(iso)).date;
const round2 = (n: number) => Math.round(n * 100) / 100;
const net = (o: Order) => o.totals.total - (o.payment.refundedAmount ?? 0);

export interface OrganicBucket { orders: number; revenue: number; profit: number }
export interface OrganicMetrics {
  from: string;
  to: string;
  orders: number;
  revenue: number;
  /** Gross profit (or revenue × margin, or revenue – see `profitBasis`). */
  profit: number;
  profitBasis: "rohertrag" | "umsatz-marge" | "umsatz";
  /** All paid orders of the period (every channel) – for the share. */
  totalRevenue: number;
  totalOrders: number;
  byLanding: Map<string, OrganicBucket>;
  byLocale: Map<string, OrganicBucket>;
  /** Organic orders whose customer said "Google-Suche" / "Google Maps" (self-reported). */
  foundViaGoogle: number;
  foundViaMaps: number;
  /** Order ids (links in the admin; no customer data). */
  orderIds: string[];
}

/**
 * Paid, non-test orders created (Vienna date) in from–to. Revenue minus partial refunds.
 * Gross profit = revenue − florist cost − delivery cost for orders with complete costs;
 * the others get revenue × the margin of the complete ones (or revenue when none is complete).
 */
export function organicMetrics(orders: Order[], from: string, to: string, opts: { useGrossProfit?: boolean } = {}): OrganicMetrics {
  const paid = orders.filter((o) => o.payment.status === "paid" && !isTestOrder(o) && localDate(o.createdAt) >= from && localDate(o.createdAt) <= to);
  const organic = paid.filter((o) => isOrganicSearch(o.analytics));

  const complete = paid.filter((o) => orderCost(o).complete);
  const completeRevenue = complete.reduce((s, o) => s + net(o), 0);
  const completeProfit = complete.reduce((s, o) => s + net(o) - orderCost(o).cost - (o.deliveryCost ?? 0), 0);
  const margin = completeRevenue > 0 ? completeProfit / completeRevenue : null;
  const useProfit = opts.useGrossProfit !== false;

  let usedMargin = false;
  const profitOf = (o: Order) => {
    if (!useProfit) return net(o);
    const c = orderCost(o);
    if (c.complete) return net(o) - c.cost - (o.deliveryCost ?? 0);
    if (margin !== null) { usedMargin = true; return net(o) * margin; }
    return net(o);
  };

  const byLanding = new Map<string, OrganicBucket>();
  const byLocale = new Map<string, OrganicBucket>();
  const add = (map: Map<string, OrganicBucket>, key: string, rev: number, profit: number) => {
    const b = map.get(key) ?? { orders: 0, revenue: 0, profit: 0 };
    b.orders += 1;
    b.revenue = round2(b.revenue + rev);
    b.profit = round2(b.profit + profit);
    map.set(key, b);
  };
  let revenue = 0;
  let profit = 0;
  for (const o of organic) {
    const rev = net(o);
    const pr = profitOf(o);
    revenue += rev;
    profit += pr;
    add(byLanding, o.analytics?.landing ? normalizePagePath(o.analytics.landing) : "(unbekannt)", rev, pr);
    add(byLocale, o.locale || "de", rev, pr);
  }
  const anyIncomplete = useProfit && organic.some((o) => !orderCost(o).complete);
  return {
    from, to,
    orders: organic.length,
    revenue: round2(revenue),
    profit: round2(profit),
    profitBasis: !useProfit ? "umsatz" : !anyIncomplete ? "rohertrag" : usedMargin ? "umsatz-marge" : "umsatz",
    totalRevenue: round2(paid.reduce((s, o) => s + net(o), 0)),
    totalOrders: paid.length,
    byLanding,
    byLocale,
    foundViaGoogle: organic.filter((o) => o.foundVia?.source === "google").length,
    foundViaMaps: organic.filter((o) => o.foundVia?.source === "maps").length,
    orderIds: organic.map((o) => o.id),
  };
}

/**
 * Hint for open action E-4: since the Ads campaign started, Google orders keep coming in but none
 * is attributed to Google Ads → auto-tagging (gclid) may be off and Ads clicks counted as organic.
 */
export function adsTaggingWarning(orders: Order[], since: string | undefined): { googleOrders: number; adsOrders: number } | null {
  if (!since) return null;
  const paid = orders.filter((o) => o.payment.status === "paid" && !isTestOrder(o) && localDate(o.createdAt) >= since);
  const googleOrders = paid.filter((o) => o.analytics?.channel === "google").length;
  const adsOrders = paid.filter((o) => o.analytics?.channel === "google_ads").length;
  return googleOrders > 0 && adsOrders === 0 ? { googleOrders, adsOrders } : null;
}

import "server-only";
import { getAccessToken, GscHttpError, parseServiceAccount, type ServiceAccount } from "@/lib/seo/jwt";

/**
 * Read-only Google Search Console API client (env-activated, docs/SEO-DASHBOARD.md).
 *
 *   GSC_SERVICE_ACCOUNT_JSON  service account key (raw JSON or Base64) – secret
 *   GSC_SITE_URL              property, e.g. sc-domain:blumora.at or https://blumora.at/
 *
 * Without both, `gscConfig()` is null and nothing is ever requested – the module works with CSV
 * imports. Errors carry only the HTTP status and the API path (never body, token or key).
 */

type Env = Record<string, string | undefined>;
type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface GscConfig { sa: ServiceAccount; siteUrl: string }

export function gscConfig(env: Env = process.env): GscConfig | null {
  const siteUrl = env.GSC_SITE_URL?.trim();
  const sa = parseServiceAccount(env.GSC_SERVICE_ACCOUNT_JSON);
  if (!siteUrl || !sa) return null;
  return { sa, siteUrl };
}
export const gscConfigured = (env: Env = process.env) => gscConfig(env) !== null;

const API = "https://www.googleapis.com/webmasters/v3";
export const ROW_LIMIT = 25_000;

export interface GscRow { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }
export interface AnalyticsQuery {
  startDate: string;
  endDate: string;
  dimensions: ("date" | "query" | "page" | "country" | "device")[];
  dataState?: "final" | "all";
}

async function call<T>(cfg: GscConfig, url: string, path: string, init: RequestInit, fetchImpl: Fetch): Promise<T> {
  const token = await getAccessToken(cfg.sa, { fetchImpl });
  const res = await fetchImpl(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!res.ok) throw new GscHttpError(res.status, path);
  return (await res.json()) as T;
}

/** All rows of a Search Analytics query (pages of 25,000 until a short page). Type "web", final data by default. */
export async function querySearchAnalytics(cfg: GscConfig, q: AnalyticsQuery, { fetchImpl = fetch as Fetch, maxPages = 20 } = {}): Promise<GscRow[]> {
  const site = encodeURIComponent(cfg.siteUrl);
  const out: GscRow[] = [];
  for (let page = 0; page < maxPages; page++) {
    const body = {
      startDate: q.startDate, endDate: q.endDate, dimensions: q.dimensions, type: "web",
      dataState: q.dataState ?? "final", rowLimit: ROW_LIMIT, startRow: page * ROW_LIMIT,
    };
    const res = await call<{ rows?: GscRow[] }>(cfg, `${API}/sites/${site}/searchAnalytics/query`, "searchAnalytics/query", { method: "POST", body: JSON.stringify(body) }, fetchImpl);
    const rows = res.rows ?? [];
    out.push(...rows);
    if (rows.length < ROW_LIMIT) break;
  }
  return out;
}

export interface GscSitemap {
  path: string; lastDownloaded?: string; lastSubmitted?: string; isPending?: boolean;
  errors?: string | number; warnings?: string | number; contents?: { type?: string; submitted?: string | number }[];
}

/** Sitemaps of the property (status box). `contents[].indexed` is deprecated and not used. */
export async function listSitemaps(cfg: GscConfig, { fetchImpl = fetch as Fetch } = {}): Promise<GscSitemap[]> {
  const res = await call<{ sitemap?: GscSitemap[] }>(cfg, `${API}/sites/${encodeURIComponent(cfg.siteUrl)}/sitemaps`, "sitemaps", { method: "GET" }, fetchImpl);
  return res.sitemap ?? [];
}

export interface InspectionResult {
  verdict?: string; coverageState?: string; indexingState?: string; lastCrawlTime?: string; googleCanonical?: string; userCanonical?: string;
}

/** URL Inspection (quota 2,000/day per property) – only for the optional daily sample. */
export async function inspectUrl(cfg: GscConfig, url: string, { fetchImpl = fetch as Fetch } = {}): Promise<InspectionResult> {
  const res = await call<{ inspectionResult?: { indexStatusResult?: InspectionResult } }>(
    cfg, "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", "urlInspection",
    { method: "POST", body: JSON.stringify({ inspectionUrl: url, siteUrl: cfg.siteUrl, languageCode: "de-AT" }) }, fetchImpl,
  );
  const r = res.inspectionResult?.indexStatusResult ?? {};
  return { verdict: r.verdict, coverageState: r.coverageState, indexingState: r.indexingState, lastCrawlTime: r.lastCrawlTime, googleCanonical: r.googleCanonical, userCanonical: r.userCanonical };
}

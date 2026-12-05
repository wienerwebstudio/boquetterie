/**
 * Types of the admin SEO module (/admin/seo, docs/SEO-DASHBOARD.md, plan in docs/seo/SEO-MODUL.md).
 * Pure – no I/O. Everything here is runtime data (`data` documents via src/lib/cms.ts), never content.
 */

export type SeoSource = "api" | "csv" | "manual";
export type SeoIntent = "transactional" | "commercial" | "local" | "informational" | "brand" | "competitor" | "unknown";
export type SeoEffort = "S" | "M" | "L";
export type SeoActionType =
  | "indexability" // target page noindex / not in the sitemap / not indexed
  | "cannibalisation" // several URLs share one query
  | "language" // query language ≠ page language, a matching language version exists
  | "target-page" // no fitting page – check whether one with real value is needed (never automatic)
  | "snippet" // good position, CTR clearly below expectation → title/description
  | "content-links" // position 11–30 → extend content + internal links
  | "protect"; // a revenue page loses clicks

/** One metric row; position as Σ position×impressions so periods aggregate correctly. */
export interface SeoMetrics { clicks: number; impressions: number; posWeighted: number }

export interface SeoDailyTotal { date: string; clicks: number; impressions: number; position: number }

/** Month shard: rows = [day of month, keyA index, keyB index, clicks, impressions, posWeighted]. */
export type SeoShardRow = [number, number, number, number, number, number];
export interface SeoShard {
  v: 1;
  month: string; // YYYY-MM
  kind: "qp" | "cp";
  /** qp: queries (normalised), cp: countries (ISO-3, upper case). */
  keysA: string[];
  /** Page paths (normalised, without host). */
  keysB: string[];
  rows: SeoShardRow[];
  fetchedAt: string;
}

export interface SeoCsvRow { key: string; clicks: number; impressions: number; position: number; ctr?: number }
export interface SeoQueryPageRow { query: string; page: string; clicks: number; impressions: number; position: number }

export interface SeoCsvImport {
  id: string;
  importedAt: string;
  fileNames: string[];
  /** Export period (inclusive). */
  from: string;
  to: string;
  /** id of the partner period of a comparison export. */
  compareOf?: string;
  queries: SeoCsvRow[];
  pages: SeoCsvRow[];
  countries: SeoCsvRow[];
  devices: SeoCsvRow[];
  dates: SeoDailyTotal[];
  queryPages: SeoQueryPageRow[];
  filters: [string, string][];
}

export interface SeoTrackedKeyword {
  id: string;
  query: string;
  locale: string;
  /** Primary URL for the query (docs/seo/KEYWORD-MAPPING.md). */
  targetPath?: string;
  /** KEYWORD-MAPPING says "neu nötig" – no fitting page exists (target-page task, never automatic). */
  newPageNeeded?: boolean;
  intent?: SeoIntent;
  source: "owner" | "gsc" | "hypothese";
  note?: string;
  createdAt: string;
}

export interface SeoManualSnapshot {
  id: string;
  date: string;
  source: "owner";
  note?: string;
  positions?: { query: string; position: number }[];
  indexing?: {
    discovered?: number; indexed?: number; notIndexed?: number; discoveredNotIndexed?: number;
    impressions?: number; clicks?: number; externalLinks?: number;
  };
}

export type SeoTaskStatus = "open" | "doing" | "done" | "dismissed";
export interface SeoTaskBaseline { date: string; clicks: number; impressions: number; position: number; revenue: number; days: number }
export interface SeoTaskState {
  id: string;
  status: SeoTaskStatus;
  note?: string;
  updatedAt: string;
  /** Figures when set to "done" – before/after comparison after 28 days. */
  baseline?: SeoTaskBaseline;
  /** Score when dismissed – the task only comes back at +20 points. */
  dismissedScore?: number;
}

export interface SeoConfig {
  brandTerms: string[];
  /** Old brand (bloomery) – observed only, never a candidate. */
  legacyBrandTerms: string[];
  competitorTerms: string[];
  intentTerms: { transactional: string[]; commercial: string[]; local: string[]; informational: string[] };
  quickWin: { minPosition: number; maxPosition: number; minImpressions: number };
  cannibalisation: { minShare: number; minImpressions: number };
  /** Expected CTR per position – an ASSUMPTION (labelled as such in the admin), replaced by own data. */
  ctrPrior: [number, number][];
  ctrShrinkK: number;
  valueShrinkK: number;
  scoreScaleEur: number;
  scoreScaleClicks: number;
  /** true: value per click from gross profit; false: from revenue. */
  useGrossProfit: boolean;
  /** Start of the Google Ads campaign (owner) – Ads clicks without gclid would count as organic from then on. */
  adsCampaignStart?: string;
}

/** Status of the Search Console API sync (no secrets, only HTTP status codes). */
export interface SeoGscMeta {
  siteUrl?: string;
  lastSyncAt?: string;
  lastFinalDate?: string;
  firstDate?: string;
  /** Next month to backfill (YYYY-MM); undefined = start with the month before the first synced one. */
  backfillCursor?: string;
  backfillDone?: boolean;
  lastError?: { at: string; status: number | string; path: string };
  sitemaps?: { path: string; lastDownloaded?: string; lastSubmitted?: string; isPending?: boolean; errors?: number; warnings?: number; submitted?: number }[];
}

export interface SeoInspection {
  path: string;
  at: string;
  verdict?: string;
  coverageState?: string;
  indexingState?: string;
  lastCrawlTime?: string;
  googleCanonical?: string;
  userCanonical?: string;
}

/** Common intermediate form of both modes (API day rows, CSV snapshots). */
export interface SeoWindowData {
  from: string;
  to: string;
  source: SeoSource;
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  queries: Map<string, SeoMetrics>;
  pages: Map<string, SeoMetrics>;
  /** query → page → metrics; null = no combined data (CSV without query×page export). */
  queryPages: Map<string, Map<string, SeoMetrics>> | null;
  /** country → page → metrics; null = no combined data. */
  countryPages: Map<string, Map<string, SeoMetrics>> | null;
  countries: Map<string, SeoMetrics>;
}

export interface SeoComparison { current: SeoWindowData; previous: SeoWindowData | null; days: number }

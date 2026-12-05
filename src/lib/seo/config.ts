/**
 * Defaults and seeds of the SEO module. Pure.
 *
 * - DEFAULT_SEO_CONFIG: code defaults; the admin may override single fields (`seo-config`).
 * - SEED_KEYWORDS / SEED_SNAPSHOT: the eight queries and the Search Console figures the owner gave
 *   on 2026-12-03 (no invented numbers). Written once, only when the documents do not exist yet.
 */
import type { SeoConfig, SeoManualSnapshot, SeoTrackedKeyword } from "@/lib/seo/types";

/**
 * Expected CTR per position. NOT a measured industry value – a cautious starting assumption,
 * shown as "Annahme" in the admin and replaced bucket by bucket by the shop's own CTR (ctr-curve.ts).
 */
export const DEFAULT_CTR_PRIOR: [number, number][] = [
  [1, 0.28], [2, 0.16], [3, 0.11], [4, 0.08], [5, 0.06], [6, 0.045], [7, 0.035], [8, 0.03], [9, 0.025], [10, 0.02],
  [15, 0.01], [20, 0.007], [30, 0.003], [50, 0.001],
];

export const DEFAULT_SEO_CONFIG: SeoConfig = {
  brandTerms: ["blumora"],
  legacyBrandTerms: ["bloomery"],
  competitorTerms: [],
  intentTerms: {
    informational: [
      "bedeutung", "was", "wie", "warum", "wann", "welche", "ideen", "tipps", "pflege", "erklärung",
      "meaning", "what", "how", "why", "when", "which", "ideas", "tips", "care",
    ],
    transactional: [
      "bestellen", "liefern", "lieferung", "lieferservice", "zustellung", "versand", "verschicken", "schicken", "senden", "kaufen", "express", "heute",
      "abo", "blumenabo", "order", "delivery", "deliver", "delivered", "send", "buy", "same day", "subscription",
    ],
    commercial: [
      "blumen", "blume", "rosen", "rose", "strauß", "strauss", "blumenstrauß", "blumenstrauss", "kranz", "trauerkranz", "gesteck", "tulpen", "orchidee", "pflanzen",
      "florist", "blumenladen", "flowers", "flower", "bouquet", "roses", "wreath", "plants", "günstig", "preis", "price", "cheap", "best",
    ],
    local: ["wien", "vienna", "österreich", "austria", "bezirk", "district"],
  },
  quickWin: { minPosition: 8, maxPosition: 30, minImpressions: 20 },
  cannibalisation: { minShare: 0.1, minImpressions: 10 },
  ctrPrior: DEFAULT_CTR_PRIOR,
  ctrShrinkK: 500,
  valueShrinkK: 30,
  scoreScaleEur: 25,
  scoreScaleClicks: 5,
  useGrossProfit: true,
  adsCampaignStart: "2026-12-03",
};

const isStrList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Stored overrides over the code defaults; anything malformed falls back to the default. */
export function mergeSeoConfig(stored: unknown): SeoConfig {
  const d = DEFAULT_SEO_CONFIG;
  if (!stored || typeof stored !== "object") return d;
  const s = stored as Partial<Record<keyof SeoConfig, unknown>>;
  const terms = (s.intentTerms && typeof s.intentTerms === "object" ? s.intentTerms : {}) as Record<string, unknown>;
  const qw = (s.quickWin && typeof s.quickWin === "object" ? s.quickWin : {}) as Record<string, unknown>;
  const cn = (s.cannibalisation && typeof s.cannibalisation === "object" ? s.cannibalisation : {}) as Record<string, unknown>;
  const prior = Array.isArray(s.ctrPrior) && s.ctrPrior.length >= 2 && s.ctrPrior.every((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]))
    ? (s.ctrPrior as [number, number][]).slice().sort((a, b) => a[0] - b[0])
    : d.ctrPrior;
  return {
    brandTerms: isStrList(s.brandTerms) && s.brandTerms.length ? s.brandTerms : d.brandTerms,
    legacyBrandTerms: isStrList(s.legacyBrandTerms) ? s.legacyBrandTerms : d.legacyBrandTerms,
    competitorTerms: isStrList(s.competitorTerms) ? s.competitorTerms : d.competitorTerms,
    intentTerms: {
      transactional: isStrList(terms.transactional) ? terms.transactional : d.intentTerms.transactional,
      commercial: isStrList(terms.commercial) ? terms.commercial : d.intentTerms.commercial,
      local: isStrList(terms.local) ? terms.local : d.intentTerms.local,
      informational: isStrList(terms.informational) ? terms.informational : d.intentTerms.informational,
    },
    quickWin: {
      minPosition: isNum(qw.minPosition) ? qw.minPosition : d.quickWin.minPosition,
      maxPosition: isNum(qw.maxPosition) ? qw.maxPosition : d.quickWin.maxPosition,
      minImpressions: isNum(qw.minImpressions) ? qw.minImpressions : d.quickWin.minImpressions,
    },
    cannibalisation: {
      minShare: isNum(cn.minShare) ? cn.minShare : d.cannibalisation.minShare,
      minImpressions: isNum(cn.minImpressions) ? cn.minImpressions : d.cannibalisation.minImpressions,
    },
    ctrPrior: prior,
    ctrShrinkK: isNum(s.ctrShrinkK) && s.ctrShrinkK >= 0 ? s.ctrShrinkK : d.ctrShrinkK,
    valueShrinkK: isNum(s.valueShrinkK) && s.valueShrinkK >= 0 ? s.valueShrinkK : d.valueShrinkK,
    scoreScaleEur: isNum(s.scoreScaleEur) && s.scoreScaleEur > 0 ? s.scoreScaleEur : d.scoreScaleEur,
    scoreScaleClicks: isNum(s.scoreScaleClicks) && s.scoreScaleClicks > 0 ? s.scoreScaleClicks : d.scoreScaleClicks,
    useGrossProfit: typeof s.useGrossProfit === "boolean" ? s.useGrossProfit : d.useGrossProfit,
    adsCampaignStart: typeof s.adsCampaignStart === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.adsCampaignStart) ? s.adsCampaignStart : d.adsCampaignStart,
  };
}

const SEED_AT = "2026-12-05T00:00:00.000Z";

/** The owner's eight queries (Search Console, 2026-12-03); target URLs from docs/seo/KEYWORD-MAPPING.md. */
export const SEED_KEYWORDS: SeoTrackedKeyword[] = [
  { id: "kw-flower-delivery-vienna-austria", query: "flower delivery vienna austria", locale: "en", targetPath: "/en", source: "owner", createdAt: SEED_AT },
  { id: "kw-flowers-delivery-vienna", query: "flowers delivery vienna", locale: "en", targetPath: "/en", source: "owner", createdAt: SEED_AT },
  { id: "kw-flower-delivery-vienna", query: "flower delivery vienna", locale: "en", targetPath: "/en", source: "owner", createdAt: SEED_AT },
  { id: "kw-same-day-flower-delivery-vienna", query: "same day flower delivery vienna", locale: "en", targetPath: "/en/same-day-flower-delivery-vienna", source: "owner", createdAt: SEED_AT },
  { id: "kw-blumen-bestellen-wien", query: "blumen bestellen wien", locale: "de", targetPath: "/", source: "owner", createdAt: SEED_AT },
  {
    id: "kw-blumenversand-wien", query: "blumenversand wien", locale: "de", targetPath: "/blumenversand-wien", source: "owner", createdAt: SEED_AT,
    note: "Kannibalisierungs-Verdacht mit / – primäre URL in Search Console (Seite × Suchanfrage) prüfen, siehe KEYWORD-MAPPING.md.",
  },
  { id: "kw-blumen-online-bestellen-wien", query: "blumen online bestellen wien", locale: "de", targetPath: "/blumen", source: "owner", createdAt: SEED_AT },
  {
    id: "kw-blumenabo-wien", query: "blumenabo wien", locale: "de", targetPath: "/blumen-abo", source: "owner", createdAt: SEED_AT,
    note: "/blumen-abo ist noindex, solange das Abo deaktiviert ist – Inhaber-Entscheidung (kein Fake-Angebot).",
  },
];

/** Owner figures from Search Console as of 2026-12-03. */
export const SEED_SNAPSHOT: SeoManualSnapshot = {
  id: "snap-2026-12-03",
  date: "2026-12-03",
  source: "owner",
  note: "Angaben des Inhabers aus Search Console. 257 externe Links, davon 254 von der Altdomain bloomery.at.",
  positions: [
    { query: "flower delivery vienna austria", position: 24.4 },
    { query: "flowers delivery vienna", position: 31.6 },
    { query: "flower delivery vienna", position: 35.1 },
    { query: "same day flower delivery vienna", position: 40.5 },
    { query: "blumen bestellen wien", position: 58.6 },
    { query: "blumenversand wien", position: 66.3 },
    { query: "blumen online bestellen wien", position: 76.2 },
    { query: "blumenabo wien", position: 13.8 },
  ],
  indexing: { discovered: 2646, indexed: 1899, notIndexed: 753, discoveredNotIndexed: 540, impressions: 3080, clicks: 88, externalLinks: 257 },
};

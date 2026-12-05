/**
 * Search intent of a query from editable word lists (config.intentTerms). Pure.
 * Order: brand (incl. old brand) → competitor → informational → transactional → commercial → local → unknown.
 * Brand queries are never score candidates (own list "Marken-Nachfrage").
 */
import type { SeoConfig, SeoIntent } from "@/lib/seo/types";
import { normalizeQuery } from "@/lib/seo/normalize";

/** A term matches a whole word, a phrase in the query, or (≥ 4 letters) part of a compound ("blumenversand" ↔ "versand"). */
export function hasTerm(query: string, term: string): boolean {
  const t = normalizeQuery(term);
  if (!t) return false;
  if (t.includes(" ")) return ` ${query} `.includes(` ${t} `);
  const words = query.split(/[\s\-–/.,:;!?()"']+/).filter(Boolean);
  return words.some((w) => w === t || (t.length >= 4 && w.includes(t)));
}

const any = (q: string, terms: string[]) => terms.some((t) => hasTerm(q, t));

export function isBrandQuery(query: string, cfg: Pick<SeoConfig, "brandTerms" | "legacyBrandTerms">): boolean {
  const q = normalizeQuery(query);
  return any(q, cfg.brandTerms) || any(q, cfg.legacyBrandTerms);
}

export function classifyIntent(query: string, cfg: Pick<SeoConfig, "brandTerms" | "legacyBrandTerms" | "competitorTerms" | "intentTerms">): SeoIntent {
  const q = normalizeQuery(query);
  if (!q) return "unknown";
  if (isBrandQuery(q, cfg)) return "brand";
  if (any(q, cfg.competitorTerms)) return "competitor";
  if (any(q, cfg.intentTerms.informational)) return "informational";
  if (any(q, cfg.intentTerms.transactional)) return "transactional";
  if (any(q, cfg.intentTerms.commercial)) return "commercial";
  if (any(q, cfg.intentTerms.local)) return "local";
  return "unknown";
}

const DE_HINTS = ["blumen", "blume", "liefern", "lieferung", "bestellen", "wien", "strauß", "strauss", "rosen", "kranz", "versand", "heute", "günstig", "geburtstag"];
const EN_HINTS = ["flowers", "flower", "delivery", "deliver", "vienna", "send", "order", "bouquet", "roses", "same day", "wreath", "birthday", "cheap"];

/**
 * Language of a query – only German and English are detected (word lists); anything else
 * (incl. Cyrillic or Arabic script) is null: a hint at most, never a sure language.
 */
export function queryLanguage(query: string): "de" | "en" | null {
  const q = normalizeQuery(query);
  const de = DE_HINTS.filter((t) => hasTerm(q, t)).length;
  const en = EN_HINTS.filter((t) => hasTerm(q, t)).length;
  if (de > en) return "de";
  if (en > de) return "en";
  return null;
}

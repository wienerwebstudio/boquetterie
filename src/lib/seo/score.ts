/**
 * SEO Opportunity Score (docs/seo/SEO-MODUL.md §6). Pure and deterministic.
 *
 *   ΔK    = I × max(0, E(T(P)) − C/I)                 additional clicks per period (lower bound)
 *   V     = (G_p + k_v · V_s) / (C_p + k_v)            value per click (gross profit, shrunk to the site value)
 *   EV    = ΔK × V × w × f(P) × τ × λ × κ             expected extra gross profit (or clicks) – an estimate
 *   Score = round(100 × (1 − exp(−(EV / e) / s)))      0–100, saturating; e = effort, s = scale
 *
 * The score is a ranking, not a revenue forecast. Every factor is returned for the tooltip.
 */
import type { SeoActionType, SeoConfig, SeoEffort, SeoIntent } from "@/lib/seo/types";
import { expectedCtr, type CtrCurve } from "@/lib/seo/ctr-curve";

/** Cautious target position: P ≤ 3 → P · ≤ 10 → 3 · ≤ 20 → 5 · ≤ 30 → 8 · else 10. */
export function targetPosition(p: number): number {
  if (p <= 3) return p;
  if (p <= 10) return 3;
  if (p <= 20) return 5;
  if (p <= 30) return 8;
  return 10;
}

/** Feasibility f(P). */
export function feasibility(p: number): number {
  if (p <= 3) return 0.5;
  if (p <= 10) return 0.85;
  if (p <= 20) return 0.75;
  if (p <= 30) return 0.55;
  if (p <= 50) return 0.3;
  return 0.12;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Trend τ from impressions and position change against the previous period; 1 without one. */
export function trendFactor(i: number, iPrev: number | null, p: number, pPrev: number | null): number {
  if (iPrev === null || pPrev === null) return 1;
  const posDelta = iPrev > 0 && pPrev > 0 ? clamp(pPrev - p, -5, 5) : 0;
  return clamp(1 + 0.5 * Math.log2((i + 10) / (iPrev + 10)) + 0.05 * posDelta, 0.6, 1.5);
}

/** Data confidence κ = min(1, √(I / 50)). */
export const confidence = (i: number) => Math.min(1, Math.sqrt(Math.max(0, i) / 50));

/** Intent weight w; brand → null (no candidate). */
export function intentWeight(intent: SeoIntent): number | null {
  switch (intent) {
    case "transactional": return 1;
    case "commercial": return 0.75;
    case "local": return 0.6;
    case "unknown": return 0.5;
    case "informational": return 0.25;
    case "competitor": return 0.1;
    case "brand": return null;
  }
}

/**
 * Target page status → λ.
 * match: fitting indexable page in the query's language · generic: home page / page type does not
 * fit · wrong-language · unknown: ranking page not known (CSV without page data) · noindex: target
 * noindex / not in the sitemap / not indexed · none: no fitting page exists (owner mapping).
 */
export type TargetStatus = "match" | "generic" | "wrong-language" | "unknown" | "noindex" | "none";
export function targetFactor(status: TargetStatus): number {
  switch (status) {
    case "match": return 1;
    case "generic":
    case "wrong-language":
    case "unknown": return 0.8;
    case "noindex": return 0.5;
    case "none": return 0.6;
  }
}

export const EFFORT: Record<SeoActionType, SeoEffort> = {
  indexability: "S", cannibalisation: "M", language: "M", "target-page": "L", snippet: "S", "content-links": "M", protect: "S",
};
export const effortFactor = (e: SeoEffort) => (e === "S" ? 1 : e === "M" ? 2 : 4);

/** Value per click; `siteValue` null = no organic revenue at all → click mode (V = 1). */
export function valuePerClick(pageProfit: number, pageClicks: number, siteValue: number | null, k: number): number {
  if (siteValue === null) return 1;
  return (pageProfit + k * siteValue) / (pageClicks + k);
}

export function scoreFromEv(ev: number, effort: SeoEffort, scale: number): number {
  if (!(ev > 0) || !(scale > 0)) return 0;
  return clamp(Math.round(100 * (1 - Math.exp(-(ev / effortFactor(effort)) / scale))), 0, 100);
}

export interface ScoreInput {
  impressions: number;
  clicks: number;
  position: number;
  prevImpressions: number | null;
  prevPosition: number | null;
  intent: SeoIntent;
  target: TargetStatus;
  action: SeoActionType;
  /** Organic gross profit (or revenue) and GSC clicks of the page in the value period. */
  pageProfit: number;
  pageClicks: number;
  /** Site-wide organic value per click; null = click mode. */
  siteValue: number | null;
}

export interface ScoreResult {
  score: number;
  ev: number;
  unit: "eur" | "clicks";
  parts: { expectedCtr: number; targetPos: number; deltaClicks: number; value: number; w: number; f: number; tau: number; lambda: number; kappa: number; effort: SeoEffort };
}

export function scoreCandidate(input: ScoreInput, curve: CtrCurve, cfg: Pick<SeoConfig, "valueShrinkK" | "scoreScaleEur" | "scoreScaleClicks">): ScoreResult | null {
  const w = intentWeight(input.intent);
  if (w === null) return null;
  const tp = targetPosition(input.position);
  const e = expectedCtr(curve, tp);
  const ctr = input.impressions > 0 ? input.clicks / input.impressions : 0;
  const deltaClicks = input.impressions * Math.max(0, e - ctr);
  const value = valuePerClick(input.pageProfit, input.pageClicks, input.siteValue, cfg.valueShrinkK);
  const f = feasibility(input.position);
  const tau = trendFactor(input.impressions, input.prevImpressions, input.position, input.prevPosition);
  const lambda = targetFactor(input.target);
  const kappa = confidence(input.impressions);
  const ev = deltaClicks * value * w * f * tau * lambda * kappa;
  const unit = input.siteValue === null ? "clicks" : "eur";
  const effort = EFFORT[input.action];
  const score = scoreFromEv(ev, effort, unit === "eur" ? cfg.scoreScaleEur : cfg.scoreScaleClicks);
  return { score, ev, unit, parts: { expectedCtr: e, targetPos: tp, deltaClicks, value, w, f, tau, lambda, kappa, effort } };
}

/** "protect": a page with organic revenue loses clicks. EV_risk = (C' − C) × V, effort S. */
export function protectScore(clicks: number, prevClicks: number, value: number, unit: "eur" | "clicks", cfg: Pick<SeoConfig, "scoreScaleEur" | "scoreScaleClicks">) {
  const ev = Math.max(0, prevClicks - clicks) * value;
  return { ev, score: scoreFromEv(ev, "S", unit === "eur" ? cfg.scoreScaleEur : cfg.scoreScaleClicks) };
}

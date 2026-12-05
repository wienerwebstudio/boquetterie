import { describe, expect, it } from "vitest";
import { DEFAULT_SEO_CONFIG } from "@/lib/seo/config";
import { buildCtrCurve, expectedCtr, priorCtr } from "@/lib/seo/ctr-curve";
import { classifyIntent, queryLanguage } from "@/lib/seo/intent";
import { feasibility, protectScore, scoreCandidate, scoreFromEv, targetPosition, trendFactor, type ScoreInput } from "@/lib/seo/score";

const cfg = DEFAULT_SEO_CONFIG;
const prior = cfg.ctrPrior;
const curve = buildCtrCurve([], prior, cfg.ctrShrinkK);

/** Rechenbeispiel docs/seo/SEO-MODUL.md §6.4 (synthetic numbers). */
const example: ScoreInput = {
  impressions: 400, clicks: 2, position: 14.2, prevImpressions: 250, prevPosition: 17,
  intent: "transactional", target: "match", action: "content-links",
  pageProfit: 0, pageClicks: 10, siteValue: 2,
};

describe("CTR curve", () => {
  it("interpolates the assumption and stays monotonic", () => {
    expect(priorCtr(1, prior)).toBe(0.28);
    expect(priorCtr(1.5, prior)).toBeCloseTo(0.22);
    expect(priorCtr(5, prior)).toBe(0.06);
    expect(priorCtr(80, prior)).toBe(0.001);
    for (let p = 1; p < 60; p += 0.5) expect(priorCtr(p + 0.5, prior)).toBeLessThanOrEqual(priorCtr(p, prior));
  });

  it("without own data the expected CTR is the assumption", () => {
    expect(expectedCtr(curve, 5)).toBeCloseTo(0.06);
    expect(expectedCtr(curve, 14.2)).toBeCloseTo(priorCtr(14.2, prior));
  });

  it("shrinks towards own data with k and forces monotony", () => {
    // Position 5 bucket: 1,000 impressions, 0 clicks → (0 + 500·0.06) / 1500 = 0.02.
    const own = buildCtrCurve([{ clicks: 0, impressions: 1000, posWeighted: 5000 }], prior, 500);
    expect(own.rows[4].expected).toBeCloseTo(0.02);
    // Position 6 (prior 0.045) must not be above position 5 now.
    expect(own.rows[5].expected).toBeLessThanOrEqual(own.rows[4].expected);
    for (let i = 1; i < own.rows.length; i++) expect(own.rows[i].expected).toBeLessThanOrEqual(own.rows[i - 1].expected);
    // Many clicks on position 1 move that bucket up.
    const strong = buildCtrCurve([{ clicks: 500, impressions: 1000, posWeighted: 1000 }], prior, 500);
    expect(strong.rows[0].expected).toBeCloseTo((500 + 500 * 0.28) / 1500);
  });
});

describe("search intent", () => {
  it("classifies with the word lists; brand and old brand are brand", () => {
    expect(classifyIntent("blumen bestellen wien", cfg)).toBe("transactional");
    expect(classifyIntent("flower delivery vienna austria", cfg)).toBe("transactional");
    expect(classifyIntent("blumenversand wien", cfg)).toBe("transactional");
    expect(classifyIntent("rosen bedeutung", cfg)).toBe("informational");
    expect(classifyIntent("rosen wien", cfg)).toBe("commercial");
    expect(classifyIntent("wien 1070", cfg)).toBe("local");
    expect(classifyIntent("blumora", cfg)).toBe("brand");
    expect(classifyIntent("bloomery wien", cfg)).toBe("brand");
    expect(classifyIntent("доставка цветов", cfg)).toBe("unknown");
  });

  it("detects German and English queries only", () => {
    expect(queryLanguage("blumen bestellen wien")).toBe("de");
    expect(queryLanguage("flower delivery vienna")).toBe("en");
    expect(queryLanguage("доставка цветов вена")).toBeNull();
  });
});

describe("opportunity score", () => {
  it("reproduces the worked example (§6.4): EV 36.35 €, score 52", () => {
    const r = scoreCandidate(example, curve, cfg)!;
    expect(targetPosition(14.2)).toBe(5);
    expect(feasibility(14.2)).toBe(0.75);
    expect(r.parts.deltaClicks).toBeCloseTo(22);
    expect(r.parts.value).toBeCloseTo(1.5);
    expect(r.parts.tau).toBeCloseTo(1.4686, 3);
    expect(r.ev).toBeCloseTo(36.35, 1);
    expect(r.score).toBe(52);
    expect(r.unit).toBe("eur");
  });

  it("gives ΔK = 0 when the CTR already meets the expectation", () => {
    const r = scoreCandidate({ ...example, clicks: 100 }, curve, cfg)!;
    expect(r.parts.deltaClicks).toBe(0);
    expect(r.score).toBe(0);
  });

  it("is monotonic in impressions and bounded 0–100", () => {
    let last = -1;
    for (const i of [10, 50, 200, 1000, 10_000, 1_000_000]) {
      const s = scoreCandidate({ ...example, impressions: i, prevImpressions: i }, curve, cfg)!.score;
      expect(s).toBeGreaterThanOrEqual(last);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
      last = s;
    }
    expect(scoreFromEv(1e9, "S", 25)).toBe(100);
    expect(scoreFromEv(-5, "S", 25)).toBe(0);
  });

  it("excludes brand queries and ranks intent, trend, target and effort", () => {
    expect(scoreCandidate({ ...example, intent: "brand" }, curve, cfg)).toBeNull();
    const s = (over: Partial<ScoreInput>) => scoreCandidate({ ...example, ...over }, curve, cfg)!.ev;
    expect(s({ intent: "informational" })).toBeLessThan(s({ intent: "transactional" }));
    expect(s({ prevImpressions: 400, prevPosition: 14.2 })).toBeLessThan(s({}));
    const noindex = scoreCandidate({ ...example, target: "noindex" }, curve, cfg)!;
    expect(noindex.parts.lambda).toBe(0.5);
    const big = scoreCandidate({ ...example, action: "target-page" }, curve, cfg)!.score;
    expect(big).toBeLessThan(scoreCandidate(example, curve, cfg)!.score);
  });

  it("uses click mode without any organic revenue and is deterministic", () => {
    const r = scoreCandidate({ ...example, siteValue: null }, curve, cfg)!;
    expect(r.unit).toBe("clicks");
    expect(r.parts.value).toBe(1);
    expect(scoreCandidate(example, curve, cfg)).toEqual(scoreCandidate(example, curve, cfg));
  });

  it("trend is 1 without a previous period and clamped", () => {
    expect(trendFactor(100, null, 10, null)).toBe(1);
    expect(trendFactor(100_000, 0, 5, 50)).toBe(1.5);
    expect(trendFactor(0, 100_000, 50, 5)).toBe(0.6);
  });

  it("protect: lost clicks of a revenue page × value", () => {
    expect(protectScore(5, 15, 3, "eur", cfg)).toEqual({ ev: 30, score: Math.round(100 * (1 - Math.exp(-30 / 25))) });
    expect(protectScore(15, 5, 3, "eur", cfg).score).toBe(0);
  });
});

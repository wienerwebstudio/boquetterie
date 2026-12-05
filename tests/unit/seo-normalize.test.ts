import { describe, expect, it } from "vitest";
import { countryIso3, isLanguageVariant, normalizePagePath, normalizeQuery, pageKind, pageLocale, parsePageUrl } from "@/lib/seo/normalize";
import { mergeSeoConfig, DEFAULT_SEO_CONFIG, SEED_KEYWORDS, SEED_SNAPSHOT } from "@/lib/seo/config";

describe("SEO normalisation", () => {
  it("normalises page URLs to paths", () => {
    expect(normalizePagePath("https://blumora.at/en/flowers/rosen?x=1#a")).toBe("/en/flowers/rosen");
    expect(normalizePagePath("https://blumora.at/")).toBe("/");
    expect(normalizePagePath("https://www.blumora.at/blumenversand-wien/")).toBe("/blumenversand-wien");
    expect(normalizePagePath("/de/blumen")).toBe("/blumen");
    expect(normalizePagePath("https://blumora.at/de")).toBe("/");
    expect(normalizePagePath("https://blumora.at/tr/%C3%BCr%C3%BCn")).toBe("/tr/ürün");
  });

  it("flags the old domain and foreign hosts", () => {
    expect(parsePageUrl("https://bloomery.at/blumen")).toEqual({ path: "/blumen", legacy: true, foreign: false });
    expect(parsePageUrl("https://blumora.at/blumen").legacy).toBe(false);
    expect(parsePageUrl("https://example.com/x").foreign).toBe(true);
    expect(parsePageUrl("/x").foreign).toBe(false);
  });

  it("normalises queries", () => {
    expect(normalizeQuery("  Blumen   Bestellen WIEN ")).toBe("blumen bestellen wien");
  });

  it("reads language and page type of a path", () => {
    expect(pageLocale("/bks/cvijece")).toBe("bks");
    expect(pageLocale("/blumen")).toBe("de");
    expect(pageLocale("/en")).toBe("en");
    expect(pageKind("/")).toBe("home");
    expect(pageKind("/en/flowers/rosen")).toBe("category");
    expect(pageKind("/blumenversand-wien")).toBe("landing");
    expect(pageKind("/en/send-flowers-vienna")).toBe("landing");
  });

  it("knows language variants (shop routes) but not topic pages of two languages", () => {
    expect(isLanguageVariant("/blumen/rosen", "/en/flowers/rosen")).toBe(true);
    expect(isLanguageVariant("/blumenversand-wien", "/en/send-flowers-vienna")).toBe(false);
    expect(isLanguageVariant("/", "/en")).toBe(true);
  });

  it("maps country names and codes to ISO-3", () => {
    expect(countryIso3("aut")).toBe("AUT");
    expect(countryIso3("Österreich")).toBe("AUT");
    expect(countryIso3("Austria")).toBe("AUT");
    expect(countryIso3("Germany")).toBe("DEU");
    expect(countryIso3("Atlantis")).toBe("Atlantis");
  });
});

describe("SEO config and seeds", () => {
  it("falls back to the defaults for anything malformed", () => {
    expect(mergeSeoConfig(null)).toEqual(DEFAULT_SEO_CONFIG);
    const c = mergeSeoConfig({ quickWin: { minPosition: "x", maxPosition: 25 }, brandTerms: [], ctrPrior: [[1, 0.3]] });
    expect(c.quickWin).toEqual({ minPosition: 8, maxPosition: 25, minImpressions: 20 });
    expect(c.brandTerms).toEqual(["blumora"]);
    expect(c.ctrPrior).toEqual(DEFAULT_SEO_CONFIG.ctrPrior);
  });

  it("seeds exactly the owner's eight queries and figures (2026-12-03)", () => {
    expect(SEED_KEYWORDS.map((k) => k.query)).toEqual([
      "flower delivery vienna austria", "flowers delivery vienna", "flower delivery vienna", "same day flower delivery vienna",
      "blumen bestellen wien", "blumenversand wien", "blumen online bestellen wien", "blumenabo wien",
    ]);
    expect(SEED_SNAPSHOT.positions?.map((p) => p.position)).toEqual([24.4, 31.6, 35.1, 40.5, 58.6, 66.3, 76.2, 13.8]);
    expect(SEED_SNAPSHOT.indexing).toEqual({ discovered: 2646, indexed: 1899, notIndexed: 753, discoveredNotIndexed: 540, impressions: 3080, clicks: 88, externalLinks: 257 });
  });
});

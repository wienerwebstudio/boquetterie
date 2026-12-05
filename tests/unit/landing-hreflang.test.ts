import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { LandingPage } from "@/types";
import { LIVE_LOCALES, LOCALES, type Locale } from "@/i18n/config";
import { LANDING_HREFLANG_GROUPS, landingHreflangGroup, landingLanguageAlternates } from "@/lib/landing-hreflang";

/** hreflang between equivalent topic pages of different languages (src/lib/landing-hreflang.ts). */

const landingFor = (l: Locale): LandingPage[] => {
  const file = path.join(process.cwd(), "content", `${l === "de" ? "landing-pages" : `landing-pages-${l}`}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as LandingPage[]) : [];
};

const all = () => true;

describe("landing hreflang table", () => {
  it("only names topic pages that exist in the repository content", () => {
    for (const [group, slugs] of Object.entries(LANDING_HREFLANG_GROUPS)) {
      for (const [l, slug] of Object.entries(slugs) as [Locale, string][]) {
        expect(LOCALES, `${group}/${l}`).toContain(l);
        expect(landingFor(l).some((p) => p.slug === slug), `${group}: ${l}/${slug}`).toBe(true);
      }
    }
  });

  it("puts a page in at most one group and covers the six core pages of every language", () => {
    const seen = new Set<string>();
    for (const slugs of Object.values(LANDING_HREFLANG_GROUPS)) {
      for (const [l, slug] of Object.entries(slugs)) {
        expect(seen.has(`${l}/${slug}`), `${l}/${slug}`).toBe(false);
        seen.add(`${l}/${slug}`);
      }
    }
    for (const l of LIVE_LOCALES.filter((x) => x !== "de")) {
      const core = landingFor(l).slice(0, 6).map((p) => p.slug);
      const grouped = core.filter((slug) => landingHreflangGroup(l, slug));
      // ce has no funeral page among its first six; every other language groups all six.
      expect(grouped.length, l).toBeGreaterThanOrEqual(l === "ce" ? 5 : 6);
    }
  });
});

describe("landingLanguageAlternates", () => {
  it("builds the same reciprocal set for every member, BKS as bs/hr/sr, x-default on German", () => {
    const en = landingLanguageAlternates("en", "same-day-flower-delivery-vienna", all, LIVE_LOCALES)!;
    expect(en.en).toBe("/en/same-day-flower-delivery-vienna");
    expect(en.de).toBe("/blumen-heute-liefern-wien");
    expect(en["x-default"]).toBe("/blumen-heute-liefern-wien");
    expect([en.bs, en.hr, en.sr]).toEqual(Array(3).fill("/bks/dostava-cvijeca-isti-dan"));
    const de = landingLanguageAlternates("de", "blumen-heute-liefern-wien", all, LIVE_LOCALES);
    const tr = landingLanguageAlternates("tr", "viyana-ayni-gun-cicek-teslimati", all, LIVE_LOCALES);
    expect(de).toEqual(en);
    expect(tr).toEqual(en);
  });

  it("has no x-default without a German member", () => {
    const alt = landingLanguageAlternates("en", "florist-vienna", all, LIVE_LOCALES)!;
    expect(alt.tr).toBe("/tr/viyana-cicekci");
    expect(alt.de).toBeUndefined();
    expect(alt["x-default"]).toBeUndefined();
  });

  it("skips members that are not listed (missing, noindex) and needs at least two", () => {
    const notEn = (l: Locale) => l !== "en";
    const de = landingLanguageAlternates("de", "blumen-ins-krankenhaus-liefern-wien", notEn, LIVE_LOCALES);
    expect(de).toBeUndefined();
    const delivery = landingLanguageAlternates("de", "blumenversand-wien", notEn, LIVE_LOCALES)!;
    expect(delivery.en).toBeUndefined();
    expect(delivery.ru).toBe("/ru/dostavka-cvetov-vena");
    // A page that is itself not listed gets no hreflang.
    expect(landingLanguageAlternates("en", "send-flowers-vienna", notEn, LIVE_LOCALES)).toBeUndefined();
    // Languages that are not live are left out.
    expect(landingLanguageAlternates("en", "send-flowers-vienna", all, ["de", "en"])).toEqual({
      de: "/blumenversand-wien", en: "/en/send-flowers-vienna", "x-default": "/blumenversand-wien",
    });
  });

  it("returns nothing for topic pages without an equivalent", () => {
    expect(landingLanguageAlternates("de", "blumen-zum-geburtstag", all, LIVE_LOCALES)).toBeUndefined();
    expect(landingLanguageAlternates("tr", "anneler-gunu-cicek", all, LIVE_LOCALES)).toBeUndefined();
    expect(landingLanguageAlternates("en", "does-not-exist", all, LIVE_LOCALES)).toBeUndefined();
  });
});

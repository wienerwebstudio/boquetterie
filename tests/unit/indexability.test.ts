import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import fs from "node:fs";
import path from "node:path";
import type { Category, FAQ, LandingPage, Occasion, Product } from "@/types";
import { LIVE_LOCALES, type Locale } from "@/i18n/config";
import {
  DUP_PRODUCT_JACCARD, GERMAN_WORD_SHARE, MIN_PRODUCTS, MIN_UNIQUE_WORDS, TARGET_PRODUCTS,
  evaluateLanding, evaluateLandingPages, evaluateListings, germanShare, ownText, words,
} from "@/lib/seo/indexability";
import { diversifyByCategory, landingProducts } from "@/lib/landing-products";
import { LANDING_FILTER_UPDATES, sameFilter, updateLandingFilters } from "@/lib/landing-filter-updates";
import { LANDING_PAGES_WAVE2_DE, LANDING_PAGES_WAVE2_EN } from "@/lib/landing-pages-wave2";
import { CONTENT_MIGRATIONS, migrateDocument } from "@/lib/content-migrations";
import { LANDING_GROUPS } from "@/lib/landing-links";

/**
 * The indexability gate (src/lib/seo/indexability.ts): rules on synthetic data, a scan of the
 * repository content (no hard failures on topic pages) and the soft-criteria ratchet.
 */

const read = <T,>(name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${name}.json`), "utf8")) as T;
const products = read<Product[]>("products").filter((p) => p.active);
const categories = read<Category[]>("categories");
const occasions = read<Occasion[]>("occasions");
const faqs = read<FAQ[]>("faqs");
const landingFile = (l: Locale) => (l === "de" ? "landing-pages" : `landing-pages-${l}`);
const landingFor = (l: Locale): LandingPage[] =>
  fs.existsSync(path.join(process.cwd(), "content", `${landingFile(l)}.json`)) ? read<LandingPage[]>(landingFile(l)) : [];

/* ---------------- synthetic fixtures ---------------- */

const product = (slug: string, over: Partial<Product> = {}): Product => ({
  id: `p-${slug}`, slug, name: slug, description: "", category: "bunt", occasions: ["geburtstag"], colors: ["gelb"], styles: [],
  seasons: ["ganzjaehrig"], tags: [], sizes: [{ id: "m", label: "M", price: 40 }], basePrice: 40, stock: null, deliverable: true,
  bestseller: false, isNew: false, sameDayCapable: true, active: true, images: [], flowers: [],
  ...over,
} as unknown as Product);

const text = (n: number, seed: string) => Array.from({ length: n }, (_, i) => `${seed}${i % 97}`).join(" ");
const page = (slug: string, over: Partial<LandingPage> = {}): LandingPage => ({
  slug, title: `Title ${slug}`, headline: `Headline ${slug}`, intro: `Intro ${slug}`,
  productFilter: { occasions: ["geburtstag"], limit: 8 },
  sections: [{ heading: "A", paragraphs: [text(300, slug)] }],
  faqIds: [], seo: { title: `SEO ${slug}`, description: `Description ${slug}` },
  ...over,
});

const six = ["a", "b", "c", "d", "e", "f"].map((s) => product(s));
const ctx = (siblings: LandingPage[], over: Partial<Parameters<typeof evaluateLanding>[1]> = {}) =>
  ({ locale: "en", products: six, categories: [] as Category[], siblings, liveLocales: LIVE_LOCALES, ...over });
const codes = (list: { code: string }[]) => list.map((r) => r.code);

describe("indexability rules", () => {
  it("passes a page with enough products, own text and no overlap", () => {
    const p = page("ok", {
      productFilter: { occasions: ["geburtstag"], colors: ["gelb"], limit: 8 },
      sections: [{ heading: "A", paragraphs: [Array.from({ length: 300 }, (_, i) => `word${i}`).join(" ")] }],
    });
    const v = evaluateLanding(p, ctx([p]));
    expect(v.indexable).toBe(true);
    expect(v.hard).toEqual([]);
    expect(v.soft).toEqual([]);
    expect(v.shown).toHaveLength(6);
  });

  it(`fails pages with fewer than ${MIN_PRODUCTS} orderable products (sold out and price pending do not count)`, () => {
    const p = page("few");
    const three = [product("a"), product("b"), product("c"), product("d", { stock: 0 }), product("e", { pricePending: true })];
    const v = evaluateLanding(p, ctx([p], { products: three }));
    expect(v.indexable).toBe(false);
    expect(codes(v.hard)).toEqual(["few-products"]);
    expect(codes(v.soft)).toContain("below-target");
    expect(evaluateLanding(p, ctx([p], { products: [...three, product("f")] })).indexable).toBe(true);
  });

  it("fails placeholder pages", () => {
    const flagged = page("ph", { sections: [{ heading: "x", paragraphs: [text(300, "ph")], placeholder: true }] });
    expect(codes(evaluateLanding(flagged, ctx([flagged])).hard)).toEqual(["placeholder"]);
    const marker = page("mk", { intro: "Lieferung an […]" });
    expect(codes(evaluateLanding(marker, ctx([marker])).hard)).toContain("placeholder");
  });

  it("fails languages that are not live and pages without required text", () => {
    const p = page("x");
    expect(codes(evaluateLanding(p, ctx([p], { liveLocales: ["de"] })).hard)).toEqual(["locale-not-live"]);
    const empty = page("y", { seo: { title: "", description: "d" } });
    expect(evaluateLanding(empty, ctx([empty])).hard[0]).toMatchObject({ code: "untranslated", detail: "empty: seo.title" });
  });

  it("fails a non-German page that is mostly German, never a German one", () => {
    const german = "Wir liefern Blumen in alle Bezirke und das auch am Sonntag. Der Strauß wird für dich gebunden, nicht im Lager.";
    const p = page("de-text", { intro: german, sections: [{ heading: "A", paragraphs: [german.repeat(4)] }] });
    expect(codes(evaluateLanding(p, ctx([p])).hard)).toContain("untranslated");
    expect(codes(evaluateLanding(p, ctx([p], { locale: "de" })).hard)).not.toContain("untranslated");
    // Words other languages share with German do not count: "die" (en), "der" (da/no), "mit" (hu), "in", Strauss.
    expect(germanShare("die in der mit an so Strauss")).toBe(0);
  });

  it("fails only the later of two pages with the same products and largely the same text", () => {
    const body = { heading: "A", paragraphs: [text(300, "same")] };
    const first = page("first", { sections: [body] });
    const second = page("second", { sections: [body] });
    const v = evaluateLandingPages([first, second], { locale: "en", products: six, categories: [], liveLocales: LIVE_LOCALES });
    expect(v.get("first")!.indexable).toBe(true);
    expect(v.get("second")!.hard).toEqual([{ code: "duplicate", detail: expect.stringMatching(/^first \(text 0\.9\d\)$/) }]);
    // Same products, different text → only the soft "same-products".
    const third = page("third");
    const w = evaluateLandingPages([first, third], { locale: "en", products: six, categories: [], liveLocales: LIVE_LOCALES });
    expect(w.get("third")!.indexable).toBe(true);
    expect(codes(w.get("third")!.soft)).toContain("same-products");
    expect(codes(w.get("first")!.soft)).not.toContain("same-products");
  });

  it("flags thin text and filters that only repeat a category or occasion listing (soft)", () => {
    const p = page("thin", { sections: [{ heading: "A", paragraphs: ["short"] }], productFilter: { category: "rosen", limit: 8 } });
    const v = evaluateLanding(p, ctx([p], { categories: [{ slug: "rosen", rule: { categorySlugs: ["bunt"] } } as unknown as Category] }));
    expect(v.indexable).toBe(true);
    expect(v.soft).toEqual(expect.arrayContaining([
      { code: "thin-text", detail: expect.stringContaining(`< ${MIN_UNIQUE_WORDS}`) },
      { code: "listing-overlap", detail: "/blumen/rosen" },
    ]));
    const occasion = page("occ", { productFilter: { occasions: ["geburtstag"], limit: 8 } });
    expect(evaluateLanding(occasion, ctx([occasion])).soft).toContainEqual({ code: "listing-overlap", detail: "/anlaesse/geburtstag" });
  });

  it("judges categories and occasions by their unfiltered listing", () => {
    const cats = [{ slug: "bunt", rule: {} }, { slug: "leer", rule: {} }] as unknown as Category[];
    const v = evaluateListings(six, cats, [{ slug: "geburtstag" }, { slug: "hochzeit" }]);
    expect(v.get("category:bunt")!.indexable).toBe(true);
    expect(codes(v.get("category:leer")!.hard)).toEqual(["few-products"]);
    expect(codes(v.get("occasion:hochzeit")!.hard)).toEqual(["few-products"]);
    // Occasion with exactly the products of a category → soft overlap.
    expect(v.get("occasion:geburtstag")!.soft).toContainEqual({ code: "listing-overlap", detail: "/blumen/bunt" });
  });
});

describe("landing products", () => {
  const mixed = [
    product("r1", { category: "rosen" }), product("r2", { category: "rosen" }), product("r3", { category: "rosen" }),
    product("p1", { category: "pastell" }), product("r4", { category: "rosen" }), product("b1", { category: "bunt", basePrice: 20 }),
  ];

  it("diversifies by category without dropping products", () => {
    expect(diversifyByCategory(mixed, 1).map((p) => p.slug)).toEqual(["r1", "p1", "b1", "r2", "r3", "r4"]);
    expect(diversifyByCategory(mixed, 2).map((p) => p.slug)).toEqual(["r1", "r2", "p1", "b1", "r3", "r4"]);
    expect(diversifyByCategory(mixed)).toBe(mixed);
  });

  it("puts active pinned products first, then the filter hits, cut to the limit", () => {
    const inactive = product("gone", { active: false });
    const list = landingProducts({ pin: ["b1", "gone", "b1"], diversify: 1, limit: 4 }, [...mixed, inactive], []);
    expect(list.map((p) => p.slug)).toEqual(["b1", "r1", "p1", "r2"]);
    expect(landingProducts({ maxPrice: 30 }, mixed, []).map((p) => p.slug)).toEqual(["b1"]);
    expect(landingProducts({ sort: "price-asc", limit: 1 }, mixed, [])[0].slug).toBe("b1");
  });
});

/* ---------------- repository content ---------------- */

type Scan = { locale: Locale; slug: string; hard: string[]; soft: string[] };
const scan: Scan[] = LIVE_LOCALES.flatMap((l) => {
  const pages = landingFor(l);
  const verdicts = evaluateLandingPages(pages, { locale: l, products, categories, liveLocales: LIVE_LOCALES });
  return pages.map((p) => ({ locale: l, slug: p.slug, hard: verdicts.get(p.slug)!.hard.map((r) => r.code), soft: verdicts.get(p.slug)!.soft.map((r) => r.code) }));
});

/** Listings that are thin today (too few products). The gate makes them noindex until products are added. */
const THIN_LISTINGS = ["category:saisonal", "category:bestseller", "category:neu", "category:blumenboxen", "occasion:geburt", "occasion:hochzeit"];

describe("repository content against the gate", () => {
  it("has no topic page in any live language that fails a hard criterion", () => {
    expect(scan.length).toBeGreaterThan(270);
    expect(scan.filter((s) => s.hard.length).map((s) => `${s.locale}/${s.slug}: ${s.hard.join(",")}`)).toEqual([]);
  });

  it("knows exactly which category and occasion listings are too thin to be indexed", () => {
    const thin = [...evaluateListings(products, categories, occasions)].filter(([, v]) => !v.indexable).map(([k]) => k);
    expect(thin.sort()).toEqual([...THIN_LISTINGS].sort());
  });

  it("separates German from translated text with a wide margin (language check calibration)", () => {
    const share = (p: LandingPage) => germanShare([p.title, ownText(p), p.seo.title, p.seo.description].join(" "));
    for (const p of landingFor("de")) expect(share(p), p.slug).toBeGreaterThan(GERMAN_WORD_SHARE * 2);
    for (const l of LIVE_LOCALES.filter((x) => x !== "de")) {
      for (const p of landingFor(l)) expect(share(p), `${l}/${p.slug}`).toBeLessThan(GERMAN_WORD_SHARE / 2);
    }
  });

  /**
   * Ratchet: soft failures may only shrink. A new page must meet every soft criterion; when a
   * listed page is fixed, its entry has to be removed from the baseline.
   */
  it("keeps soft failures within the baseline, and the baseline only shrinks", () => {
    const baselineFile = path.join(process.cwd(), "tests", "unit", "fixtures", "seo-soft-baseline.json");
    const baseline = new Set(JSON.parse(fs.readFileSync(baselineFile, "utf8")) as string[]);
    const current = new Set(scan.flatMap((s) => s.soft.map((code) => `${s.locale}/${s.slug}/${code}`)));
    expect([...current].filter((k) => !baseline.has(k)), "new soft failures").toEqual([]);
    expect([...baseline].filter((k) => !current.has(k)), "fixed – remove from the baseline").toEqual([]);
  });

  it("thresholds stay in a sensible order", () => {
    expect(MIN_PRODUCTS).toBeLessThan(TARGET_PRODUCTS);
    expect(DUP_PRODUCT_JACCARD).toBeLessThan(1);
    expect(words("Blumen, Sträuße – 25 Sprachen!")).toEqual(["blumen", "sträuße", "25", "sprachen"]);
  });
});

/* ---------------- filter update migration ---------------- */

describe("2026-12-05 landing filter updates", () => {
  it("are already applied to the repository content (content and migration agree)", () => {
    for (const l of LIVE_LOCALES) {
      const doc = landingFor(l);
      expect(updateLandingFilters(doc, l), l).toBe(doc);
    }
  });

  it("change only filters that still have the old value, never an admin edit", () => {
    const old = [{ slug: "send-flowers-vienna", productFilter: { limit: 8 } }];
    const next = updateLandingFilters(old, "en") as typeof old;
    expect(next[0].productFilter).toEqual({ diversify: 2, limit: 8 });
    expect(updateLandingFilters(next, "en")).toBe(next);
    const edited = [{ slug: "send-flowers-vienna", productFilter: { limit: 6 } }];
    expect(updateLandingFilters(edited, "en")).toBe(edited);
    // Key order does not matter.
    expect(sameFilter({ occasions: ["a"], limit: 8 }, { limit: 8, occasions: ["a"] })).toBe(true);
    // The weekend page gets its own rule, not the hub's.
    const weekend = updateLandingFilters([{ slug: "blumen-am-wochenende-liefern", productFilter: { limit: 8 } }], "de") as typeof old;
    expect(weekend[0].productFilter).toEqual({ diversify: 1, limit: 8 });
  });

  it("run as content migrations for every live language", () => {
    const m = CONTENT_MIGRATIONS.find((x) => x.id === "2026-12-05-seo-landing-filters")!;
    expect(Object.keys(m.transform!).sort()).toEqual(LIVE_LOCALES.map(landingFile).sort());
    const stored = [{ slug: "dostavka-cvetov-vena", productFilter: { sameDayOnly: true, limit: 8 } }];
    expect((migrateDocument(m, "landing-pages-ru", stored) as typeof stored)[0].productFilter).toEqual({ sameDayOnly: true, sort: "price-asc", diversify: 2, limit: 8 });
    expect(LANDING_FILTER_UPDATES.every((u) => !sameFilter(u.from, u.to))).toBe(true);
    const ids = CONTENT_MIGRATIONS.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("the Christmas page leads with the Christmas wreaths while they are on sale", () => {
    const xmas = landingFor("de").find((p) => p.slug === "blumen-zu-weihnachten")!;
    const shown = landingProducts(xmas.productFilter, products, categories);
    expect(shown.slice(0, 2).every((p) => p.category === "advent")).toBe(true);
  });
});

/* ---------------- wave 2: new topic pages ---------------- */

describe("landing pages wave 2 (hospital, hotel)", () => {
  const all = [...LANDING_PAGES_WAVE2_DE.map((p) => ["de", p] as const), ...LANDING_PAGES_WAVE2_EN.map((p) => ["en", p] as const)];

  it("ships every page in the repository content, unchanged", () => {
    for (const [l, p] of all) expect(landingFor(l).find((x) => x.slug === p.slug), p.slug).toEqual(p);
  });

  it("meets every hard and soft criterion of the gate", () => {
    for (const [l, p] of all) {
      const s = scan.find((x) => x.locale === l && x.slug === p.slug)!;
      expect(s.hard, p.slug).toEqual([]);
      expect(s.soft, p.slug).toEqual([]);
    }
  });

  it("uses existing FAQs, images and links, short SEO texts and a group", () => {
    const faqIds = new Set(faqs.map((f) => f.id));
    const slugs = { de: new Set(landingFor("de").map((p) => p.slug)), en: new Set(landingFor("en").map((p) => p.slug)) };
    for (const [l, p] of all) {
      expect(p.seo.title.length, p.slug).toBeLessThanOrEqual(l === "de" ? 60 : 70);
      expect(p.seo.description.length, p.slug).toBeLessThanOrEqual(155);
      for (const id of p.faqIds) expect(faqIds.has(id), `${p.slug}: ${id}`).toBe(true);
      if (p.image) expect(fs.existsSync(path.join(process.cwd(), "public", p.image)), p.image).toBe(true);
      for (const s of p.sections) for (const t of s.paragraphs) for (const m of t.matchAll(/\]\((\/[^)]*)\)/g)) {
        const [, first, second] = m[1].split("/");
        const ok = first === "anlaesse" ? occasions.some((o) => o.slug === second)
          : second === undefined && (slugs[l].has(first) || ["firmenkunden"].includes(first));
        expect(ok, `${p.slug}: ${m[1]}`).toBe(true);
      }
      // No guarantees, no greeting cards, no fee amounts, no placeholders.
      expect(JSON.stringify(p), p.slug).not.toMatch(/garantiert|guarantee|Grußkarte|greeting card|\d[,.]\d0\s?€|\[…\]/i);
    }
    const grouped = new Set(LANDING_GROUPS.flatMap((g) => g.slugs));
    for (const p of LANDING_PAGES_WAVE2_DE) expect(grouped.has(p.slug), p.slug).toBe(true);
  });

  it("are added by a content migration that never overwrites a stored page", () => {
    const m = CONTENT_MIGRATIONS.find((x) => x.id === "2026-12-05-seo-landing-wave2")!;
    const stored = [{ slug: "blumen-ins-hotel-liefern-wien", title: "Vom Admin geändert" }];
    const next = migrateDocument(m, "landing-pages", stored) as { slug: string; title: string }[];
    expect(next[0]).toBe(stored[0]);
    expect(next.map((p) => p.slug)).toEqual(["blumen-ins-hotel-liefern-wien", "blumen-ins-krankenhaus-liefern-wien"]);
    expect(migrateDocument(m, "landing-pages", next)).toBe(next);
    expect((migrateDocument(m, "landing-pages-en", []) as { slug: string }[]).map((p) => p.slug)).toEqual(["hospital-flower-delivery-vienna"]);
  });
});

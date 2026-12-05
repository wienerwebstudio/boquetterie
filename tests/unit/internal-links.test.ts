import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Category, LandingPage, Occasion, Product } from "@/types";
import { LIVE_LOCALES, type Locale } from "@/i18n/config";
import { LANDING_TOPICS, inSeason, topicOf, type LandingTopic } from "@/lib/landing-topics";
import { pageKind, relatedLandingPages } from "@/lib/landing-links";
import {
  colorSiblings, deliveryOptionLinks, deliveryPageLinks, homeTopicLinks, landingLinksForCategory, landingLinksForOccasion,
  landingParent, occasionCategoryPairs, occasionCounterpart, categoryCounterpart, pickRelated, productLine, productOccasionLinks, withCounterpart,
} from "@/lib/internal-links";

const read = <T,>(file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${file}.json`), "utf8")) as T;
const pagesOf = (l: string) => read<LandingPage[]>(l === "de" ? "landing-pages" : `landing-pages-${l}`);
const products = read<Product[]>("products");
const occasions = read<Occasion[]>("occasions");
const categories = read<Category[]>("categories");
const homepage = read<{ occasions: { slugs: string[] }; collections: { slugs: string[] } }>("homepage");
const TODAY = "2026-12-05";
const hrefs = (items: { href: string }[]) => items.map((i) => i.href);
const bySlug = (slug: string) => products.find((p) => p.slug === slug)!;

describe("topic table (src/lib/landing-topics.ts)", () => {
  it("only names topic pages that exist, each page at most once per language", () => {
    for (const [topic, def] of Object.entries(LANDING_TOPICS)) {
      for (const [l, slug] of Object.entries(def.slugs)) {
        expect(pagesOf(l).some((p) => p.slug === slug), `${topic} ${l}/${slug}`).toBe(true);
      }
    }
    for (const l of LIVE_LOCALES) {
      const slugs = Object.values(LANDING_TOPICS).map((d) => d.slugs[l]).filter(Boolean);
      expect(new Set(slugs).size, l).toBe(slugs.length);
    }
  });

  it("every live language has a delivery hub and a same-day page", () => {
    for (const l of LIVE_LOCALES) {
      expect(LANDING_TOPICS.delivery.slugs[l], l).toBeTruthy();
      expect(LANDING_TOPICS["same-day"].slugs[l], l).toBeTruthy();
    }
  });

  it("season windows, including one across the year end", () => {
    expect(inSeason("christmas", "2026-12-05")).toBe(true);
    expect(inSeason("christmas", "2026-12-27")).toBe(false);
    expect(inSeason("valentines", "2027-02-14")).toBe(true);
    expect(inSeason("valentines", "2027-02-15")).toBe(false);
    expect(inSeason("roses", "2026-07-01")).toBe(true);
    expect(topicOf("en", "send-flowers-vienna")).toBe("delivery");
    expect(topicOf("de", "blumen-fuer-mama")).toBeNull();
  });
});

describe("home page topic links", () => {
  it("every live language: 4–6 existing pages, delivery hub and same day included, no duplicates", () => {
    for (const l of LIVE_LOCALES) {
      const pages = pagesOf(l);
      const links = homeTopicLinks(pages, l, TODAY);
      expect(links.length, l).toBeGreaterThanOrEqual(4);
      expect(links.length, l).toBeLessThanOrEqual(6);
      expect(new Set(hrefs(links)).size, l).toBe(links.length);
      for (const x of links) expect(pages.some((p) => `/${p.slug}` === x.href && p.title === x.label), `${l} ${x.href}`).toBe(true);
      expect(hrefs(links), l).toContain(`/${LANDING_TOPICS.delivery.slugs[l]}`);
      expect(hrefs(links), l).toContain(`/${LANDING_TOPICS["same-day"].slugs[l]}`);
    }
  });

  it("German: core topics plus one seasonal slot", () => {
    expect(hrefs(homeTopicLinks(pagesOf("de"), "de", TODAY))).toEqual([
      "/blumenversand-wien", "/blumen-heute-liefern-wien", "/blumen-am-wochenende-liefern", "/rosen-liefern",
      "/blumen-zum-geburtstag", "/blumen-zu-weihnachten",
    ]);
    const summer = hrefs(homeTopicLinks(pagesOf("de"), "de", "2026-08-15")); // no seasonal topic in August
    expect(summer).not.toContain("/blumen-zu-weihnachten");
    expect(summer).toContain("/guenstige-blumen-wien");
    expect(hrefs(homeTopicLinks(pagesOf("de"), "de", "2027-02-01"))).toContain("/valentinstag-blumen-wien");
  });

  it("English: hub first, hotel and funeral pages included", () => {
    const en = hrefs(homeTopicLinks(pagesOf("en"), "en", TODAY));
    expect(en[0]).toBe("/send-flowers-vienna");
    expect(en).toEqual(expect.arrayContaining(["/same-day-flower-delivery-vienna", "/funeral-flowers-vienna", "/flowers-for-hotel-guests-vienna"]));
  });

  it("never links a page with a placeholder section", () => {
    const de = pagesOf("de");
    const hub = de.find((p) => p.slug === "blumenversand-wien")!;
    const unfinished = { ...hub, sections: [...hub.sections, { heading: "x", paragraphs: ["[…]"], placeholder: true }] };
    const links = homeTopicLinks([unfinished, ...de.filter((p) => p !== hub)], "de", TODAY);
    expect(hrefs(links)).not.toContain("/blumenversand-wien");
  });
});

describe("delivery info page links", () => {
  it("German: hub, same day, weekend, evening, hospital, hotel; no same-day page while switched off", () => {
    expect(hrefs(deliveryPageLinks(pagesOf("de"), "de", { sameDayEnabled: true }))).toEqual([
      "/blumenversand-wien", "/blumen-heute-liefern-wien", "/blumen-am-wochenende-liefern", "/blumen-am-abend-liefern",
      "/blumen-ins-krankenhaus-liefern-wien", "/blumen-ins-hotel-liefern-wien",
    ]);
    expect(hrefs(deliveryPageLinks(pagesOf("de"), "de", { sameDayEnabled: false }))).not.toContain("/blumen-heute-liefern-wien");
    for (const l of LIVE_LOCALES) expect(deliveryPageLinks(pagesOf(l), l, { sameDayEnabled: true }).length, l).toBeGreaterThanOrEqual(3);
  });
});

describe("occasion and category pages", () => {
  it("occasion: counterpart topic first, then the closest filters", () => {
    expect(hrefs(landingLinksForOccasion(pagesOf("de"), "geburtstag", "de", TODAY))).toEqual([
      "/blumen-zum-geburtstag", "/blumen-fuer-die-schwester", "/mitarbeitergeschenke-blumen", "/blumen-fuer-oma",
    ]);
    expect(hrefs(landingLinksForOccasion(pagesOf("de"), "gute-besserung", "de", TODAY))[0]).toBe("/blumen-ins-krankenhaus-liefern-wien");
    expect(hrefs(landingLinksForOccasion(pagesOf("en"), "trauer", "en", TODAY))).toEqual(["/funeral-flowers-vienna"]);
    expect(hrefs(landingLinksForOccasion(pagesOf("en"), "gute-besserung", "en", TODAY))).toEqual(["/hospital-flower-delivery-vienna"]);
    // Valentine's Day only in its window.
    expect(hrefs(landingLinksForOccasion(pagesOf("de"), "liebe", "de", TODAY))).not.toContain("/valentinstag-blumen-wien");
    expect(hrefs(landingLinksForOccasion(pagesOf("de"), "liebe", "de", "2027-02-01"))[0]).toBe("/valentinstag-blumen-wien");
  });

  it("category: counterpart topic first; seasonal pages only in their window", () => {
    expect(hrefs(landingLinksForCategory(pagesOf("de"), "rosen", "de", TODAY))).toEqual(["/rosen-liefern", "/blumen-fuer-die-freundin", "/blumen-fuer-den-chef"]);
    expect(hrefs(landingLinksForCategory(pagesOf("en"), "trauer", "en", TODAY))).toEqual(["/funeral-flowers-vienna"]);
    const budget = hrefs(landingLinksForCategory(pagesOf("de"), "unter-40", "de", TODAY));
    expect(budget[0]).toBe("/guenstige-blumen-wien");
    expect(budget).toContain("/nikolo-blumen");
    expect(hrefs(landingLinksForCategory(pagesOf("de"), "unter-40", "de", "2026-12-07"))).not.toContain("/nikolo-blumen");
    expect(landingLinksForCategory(pagesOf("de"), "alle", "de", TODAY)).toEqual([]);
  });

  it("never suggests delivery pages, at most 4 links, deterministic", () => {
    for (const l of LIVE_LOCALES) {
      const pages = pagesOf(l);
      for (const o of occasions) {
        const a = landingLinksForOccasion(pages, o.slug, l, TODAY);
        expect(a.length).toBeLessThanOrEqual(4);
        expect(landingLinksForOccasion(pages, o.slug, l, TODAY)).toEqual(a);
        for (const x of a) expect(pageKind(l, x.href.slice(1)), `${l} ${o.slug} ${x.href}`).not.toBe("delivery");
      }
      for (const c of categories) {
        const a = landingLinksForCategory(pages, c.slug, l, TODAY);
        expect(a.length).toBeLessThanOrEqual(4);
        for (const x of a) expect(pageKind(l, x.href.slice(1)), `${l} ${c.slug} ${x.href}`).not.toBe("delivery");
      }
    }
    // "Gratis Blumenlieferung" filters elegant-weiss but is a delivery page.
    expect(hrefs(landingLinksForCategory(pagesOf("de"), "elegant-weiss", "de", TODAY))).not.toContain("/gratis-blumenlieferung-wien");
  });

  it("occasion and category that are practically the same listing link each other (trauer ↔ trauer)", () => {
    expect(occasionCategoryPairs(products)).toEqual([{ occasion: "trauer", category: "trauer" }]);
    expect(occasionCounterpart(products, categories, "trauer")?.href).toBe("/blumen/trauer");
    expect(categoryCounterpart(products, occasions, "trauer")?.href).toBe("/anlaesse/trauer");
    expect(occasionCounterpart(products, categories, "geburtstag")).toBeNull();
    const four = [1, 2, 3, 4].map((n) => ({ href: `/x${n}`, label: `x${n}`, key: `x${n}` }));
    const merged = withCounterpart(four, { href: "/blumen/trauer", label: "Trauer", key: "c" });
    expect(merged).toHaveLength(4);
    expect(merged[3].href).toBe("/blumen/trauer");
  });
});

describe("topic pages", () => {
  it("other languages: every page links the delivery hub and the same-day page, no self links", () => {
    for (const l of LIVE_LOCALES.filter((x) => x !== "de")) {
      const pages = pagesOf(l);
      const hub = LANDING_TOPICS.delivery.slugs[l as Locale]!;
      const sameDay = LANDING_TOPICS["same-day"].slugs[l as Locale]!;
      const inbound = new Map(pages.map((p) => [p.slug, 0]));
      for (const p of pages) {
        const related = relatedLandingPages(pages, p.slug, 8, l).map((r) => r.slug);
        expect(related.length, `${l}/${p.slug}`).toBeLessThanOrEqual(8);
        expect(related, `${l}/${p.slug}`).not.toContain(p.slug);
        expect(new Set(related).size).toBe(related.length);
        if (p.slug !== hub) expect(related, `${l}/${p.slug}`).toContain(hub);
        if (p.slug !== sameDay) expect(related, `${l}/${p.slug}`).toContain(sameDay);
        expect(relatedLandingPages(pages, p.slug, 8, l).map((r) => r.slug)).toEqual(related);
        for (const r of related) inbound.set(r, (inbound.get(r) ?? 0) + 1);
      }
      for (const [slug, n] of inbound) expect(n, `${l}/${slug}`).toBeGreaterThan(0);
    }
  });

  it("German behaviour is unchanged by the locale parameter", () => {
    const de = pagesOf("de");
    for (const p of de) expect(relatedLandingPages(de, p.slug, 8, "de")).toEqual(relatedLandingPages(de, p.slug));
  });

  it("breadcrumb parent by kind", () => {
    const parent = (l: string, slug: string) => {
      const page = pagesOf(l).find((p) => p.slug === slug)!;
      return landingParent(page, l, occasions, categories, "Lieferung")?.href ?? null;
    };
    expect(parent("de", "blumen-heute-liefern-wien")).toBe("/lieferung");
    expect(parent("de", "blumen-zum-geburtstag")).toBe("/anlaesse/geburtstag");
    expect(parent("de", "rosen-liefern")).toBe("/blumen/rosen");
    expect(parent("de", "guenstige-blumen-wien")).toBe("/blumen/unter-40");
    expect(parent("en", "funeral-flowers-vienna")).toBe("/blumen/trauer");
    expect(parent("en", "send-flowers-from-abroad")).toBe("/lieferung");
    expect(parent("de", "blumen-fuer-mama")).toBeNull();
    expect(parent("de", "blumen-ins-buero-liefern")).toBeNull();
  });

  it("click depth: every topic page of every live language is at most 3 clicks from its home page", () => {
    const priority: LandingTopic[] = ["delivery", "same-day", "weekend", "roses", "birthday", "hotel", "funeral"];
    for (const l of LIVE_LOCALES) {
      const pages = pagesOf(l);
      const depth = new Map<string, number>();
      const home = hrefs(homeTopicLinks(pages, l, TODAY)).map((h) => `topic:${h.slice(1)}`);
      const start = [
        ...home,
        ...homepage.occasions.slugs.map((s) => `occasion:${s}`),
        ...homepage.collections.slugs.filter((s) => s !== "alle").map((s) => `category:${s}`),
      ];
      const next = (node: string): string[] => {
        const at = node.indexOf(":");
        const kind = node.slice(0, at), slug = node.slice(at + 1);
        if (kind === "topic") return relatedLandingPages(pages, slug, 8, l).map((p) => `topic:${p.slug}`);
        const items = kind === "occasion" ? landingLinksForOccasion(pages, slug, l, TODAY) : landingLinksForCategory(pages, slug, l, TODAY);
        return items.map((x) => `topic:${x.href.slice(1)}`);
      };
      let frontier = start;
      for (let d = 1; frontier.length && d <= 3; d++) {
        const following: string[] = [];
        for (const n of frontier) {
          if (depth.has(n)) continue;
          depth.set(n, d);
          following.push(...next(n));
        }
        frontier = following;
      }
      for (const p of pages) expect(depth.get(`topic:${p.slug}`), `${l}/${p.slug}`).toBeLessThanOrEqual(3);
      for (const t of priority) {
        const slug = LANDING_TOPICS[t].slugs[l];
        if (slug && home.includes(`topic:${slug}`)) expect(depth.get(`topic:${slug}`)).toBe(1);
      }
      expect(depth.get(`topic:${LANDING_TOPICS.delivery.slugs[l]}`), l).toBe(1);
      expect(depth.get(`topic:${LANDING_TOPICS["same-day"].slugs[l]}`), l).toBe(1);
    }
  });
});

describe("product pages", () => {
  it("occasion links in occasion order, max 4", () => {
    const links = productOccasionLinks(bySlug("gelb-bouquet"), occasions);
    expect(hrefs(links)).toEqual(["/anlaesse/geburtstag", "/anlaesse/danke", "/anlaesse/gute-besserung", "/anlaesse/einfach-so"]);
    expect(links[0].label).toBe(occasions.find((o) => o.slug === "geburtstag")!.name);
  });

  it("delivery options: same day only when enabled and possible, funeral/hospital by product, /lieferung always last", () => {
    const base = { deliveryLabel: "Lieferung", sameDayEnabled: true };
    const rose = bySlug("red-passion");
    const de = hrefs(deliveryOptionLinks({ ...base, product: rose, pages: pagesOf("de"), locale: "de" }));
    expect(de).toEqual(["/blumen-heute-liefern-wien", "/blumen-am-wochenende-liefern", "/lieferung"]);
    expect(hrefs(deliveryOptionLinks({ ...base, sameDayEnabled: false, product: rose, pages: pagesOf("de"), locale: "de" }))).not.toContain("/blumen-heute-liefern-wien");
    expect(hrefs(deliveryOptionLinks({ ...base, product: { ...rose, sameDayCapable: false }, pages: pagesOf("de"), locale: "de" }))).not.toContain("/blumen-heute-liefern-wien");

    const wreath = bySlug("trauerkranz-weiss");
    expect(hrefs(deliveryOptionLinks({ ...base, product: wreath, pages: pagesOf("en"), locale: "en" }))).toEqual([
      "/same-day-flower-delivery-vienna", "/funeral-flowers-vienna", "/lieferung",
    ]);
    // No German funeral topic page – the funeral category is linked from the breadcrumb instead.
    expect(hrefs(deliveryOptionLinks({ ...base, product: wreath, pages: pagesOf("de"), locale: "de" })).some((h) => h.includes("trauer"))).toBe(false);

    const getWell = hrefs(deliveryOptionLinks({ ...base, product: bySlug("gelb-bouquet"), pages: pagesOf("de"), locale: "de" }));
    expect(getWell).toEqual(["/blumen-heute-liefern-wien", "/blumen-ins-krankenhaus-liefern-wien", "/blumen-am-wochenende-liefern", "/lieferung"]);
    for (const l of LIVE_LOCALES) {
      const links = deliveryOptionLinks({ ...base, product: rose, pages: pagesOf(l), locale: l });
      expect(links.length).toBeLessThanOrEqual(4);
      expect(links.at(-1)?.href).toBe("/lieferung");
    }
  });

  it("colour siblings: the same line in other colours", () => {
    const count = (slug: string) => colorSiblings(products, bySlug(slug)).length;
    expect(count("trauerbukett-rot")).toBe(5);
    expect(count("trauerkranz-weiss")).toBe(4);
    expect(count("gelb-bouquet")).toBe(5);
    expect(count("rote-anthurien-im-topf")).toBe(2);
    expect(count("weihnachtskranz-rot")).toBe(2);
    expect(count("red-passion")).toBe(0); // pink-passion is "auf Bestellung"
    expect(count("tulpenstrauss")).toBe(0); // has its own colour choice
    expect(productLine("trauerkranz-rot-gelb")).toBe("trauerkranz");
    expect(colorSiblings(products, bySlug("trauerbukett-rot")).map((p) => p.slug)).not.toContain("trauerbukett-rot");
  });

  it("recommendations: every orderable product is recommended somewhere, never itself, request-only or a colour sibling", () => {
    const active = products.filter((p) => p.active);
    const inbound = new Map<string, number>();
    for (const p of active) {
      const rel = pickRelated(active, p);
      expect(rel).toHaveLength(4);
      expect(pickRelated(active, p).map((r) => r.slug)).toEqual(rel.map((r) => r.slug));
      const siblings = colorSiblings(active, p, Infinity).map((s) => s.slug);
      for (const r of rel) {
        expect(r.slug).not.toBe(p.slug);
        expect(r.requestOnly).toBeFalsy();
        expect(siblings).not.toContain(r.slug);
        inbound.set(r.slug, (inbound.get(r.slug) ?? 0) + 1);
      }
    }
    for (const p of active.filter((x) => !x.requestOnly)) expect(inbound.get(p.slug) ?? 0, p.slug).toBeGreaterThan(0);
  });
});

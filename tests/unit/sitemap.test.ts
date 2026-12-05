import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Category, LandingPage, Occasion, Product } from "@/types";
import { LIVE_LOCALES, LOCALE_INFO, LOCALES, type Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { routes } from "@/lib/urls";
import { evaluateLandingPages, evaluateListings, listingKey } from "@/lib/seo/indexability";
import {
  buildSitemapEntries, childSitemapPath, groupSitemapEntries, parseSitemapFile, renderSitemapIndex, renderUrlset,
  type SitemapData,
} from "@/lib/sitemap-entries";

/** SEO regression tests for the sitemap, built from the repository content (content/*.json). */

const read = <T,>(name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${name}.json`), "utf8")) as T;
const SITE = "https://blumora.at";

const landingFor = (l: Locale): LandingPage[] => {
  const file = l === "de" ? "landing-pages" : `landing-pages-${l}`;
  return fs.existsSync(path.join(process.cwd(), "content", `${file}.json`)) ? read<LandingPage[]>(file) : [];
};

const products = read<Product[]>("products");
const categories = read<Category[]>("categories");
const occasions = read<Occasion[]>("occasions");

function data(over: Partial<SitemapData> = {}): SitemapData {
  return {
    siteUrl: SITE,
    products, categories, occasions,
    landingPages: Object.fromEntries(LOCALES.map((l) => [l, landingFor(l)])),
    legalPaths: [routes.legal.imprint, routes.legal.privacy, routes.legal.terms, routes.legal.withdrawal],
    subscriptionEnabled: false,
    ...over,
  };
}

const locales = LIVE_LOCALES;
const entries = buildSitemapEntries(data(), locales);
const urls = entries.map((e) => e.url);
const byUrl = new Map(entries.map((e) => [e.url, e]));

describe("sitemap entries", () => {
  it("lists every URL once, absolute on https://blumora.at, without trailing slash (except the root)", () => {
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) {
      expect(u.startsWith(`${SITE}/`) || u === SITE + "/", u).toBe(true);
      const p = u.slice(SITE.length);
      if (p !== "/") expect(p.endsWith("/"), u).toBe(false);
      expect(p, u).not.toMatch(/[?#]/);
    }
  });

  it("contains every topic page of every live language exactly once, under its own language prefix", () => {
    let total = 0;
    for (const l of locales) {
      for (const p of landingFor(l)) {
        total++;
        const url = `${SITE}${localizePath(l, `/${p.slug}`)}`;
        expect(urls.filter((u) => u === url), url).toHaveLength(1);
        expect(byUrl.get(url)?.group).toBe(`${l}-landing`);
      }
    }
    expect(total).toBeGreaterThan(200);
    expect(urls).toContain(`${SITE}/en/send-flowers-vienna`);
    expect(urls).toContain(`${SITE}/blumenversand-wien`);
    // A slug of one language never appears under another language's prefix.
    for (const l of locales) {
      const own = new Set(landingFor(l).map((p) => p.slug));
      for (const other of locales.filter((o) => o !== l)) {
        for (const p of landingFor(other)) {
          if (own.has(p.slug)) continue; // same slug in both languages (e.g. da/no) is legitimate
          expect(byUrl.has(`${SITE}${localizePath(l, `/${p.slug}`)}`), `${l}/${p.slug}`).toBe(false);
        }
      }
    }
  });

  it("lists exactly the topic pages that pass the indexability gate (same verdict as their robots meta)", () => {
    for (const l of locales) {
      const pages = landingFor(l);
      const gate = evaluateLandingPages(pages, { locale: l, products: products.filter((p) => p.active), categories, liveLocales: locales });
      for (const p of pages) {
        expect(urls.includes(`${SITE}${localizePath(l, `/${p.slug}`)}`), `${l}/${p.slug}`).toBe(gate.get(p.slug)!.indexable);
      }
    }
    // A page whose filter finds too few products is left out (and noindex), the others stay.
    const en = landingFor("en");
    const thin = { ...en[0], productFilter: { occasions: ["hochzeit"], limit: 8 } };
    const list = buildSitemapEntries(data({ landingPages: { en: [thin, ...en.slice(1)] } }), ["de", "en"]).map((e) => e.url);
    expect(list).not.toContain(`${SITE}/en/${en[0].slug}`);
    expect(list).toContain(`${SITE}/en/${en[1].slug}`);
    expect(urls).toContain(`${SITE}/blumen-ins-krankenhaus-liefern-wien`);
    expect(urls).toContain(`${SITE}/en/hospital-flower-delivery-vienna`);
  });

  it("skips topic pages with an unfinished placeholder section", () => {
    const de = landingFor("de");
    const withPlaceholder = { ...de[0], sections: [{ heading: "x", paragraphs: ["[…]"], placeholder: true }] } as LandingPage;
    const list = buildSitemapEntries(data({ landingPages: { de: [withPlaceholder, ...de.slice(1)] } }), ["de"]);
    expect(list.some((e) => e.url === `${SITE}/${de[0].slug}`)).toBe(false);
    expect(list.some((e) => e.url === `${SITE}/${de[1].slug}`)).toBe(true);
  });

  it("keeps hreflang groups reciprocal, with BKS under bs/hr/sr and x-default on German", () => {
    const translated = entries.filter((e) => e.alternates && !e.group.endsWith("-landing"));
    expect(translated.length).toBeGreaterThan(0);
    for (const e of translated) {
      const alt = e.alternates!;
      expect(Object.keys(alt)).toHaveLength(locales.reduce((n, l) => n + LOCALE_INFO[l].hreflang.length, 0) + 1);
      expect(alt.bs).toBe(alt.hr);
      expect(alt.hr).toBe(alt.sr);
      expect(alt["x-default"]).toBe(alt.de);
      expect(Object.values(alt)).toContain(e.url);
      for (const href of Object.values(alt)) {
        const other = byUrl.get(href);
        expect(other, href).toBeDefined();
        expect(other!.alternates).toEqual(alt);
      }
    }
    const rosen = byUrl.get(`${SITE}/en/flowers/rosen`);
    expect(rosen?.alternates?.de).toBe(`${SITE}/blumen/rosen`);
    expect(rosen?.alternates?.tr).toBe(`${SITE}/tr/cicekler/rosen`);
  });

  it("links equivalent topic pages of different languages reciprocally, only between listed pages", () => {
    const grouped = entries.filter((e) => e.group.endsWith("-landing") && e.alternates);
    expect(grouped.length).toBeGreaterThan(100);
    for (const e of grouped) {
      const alt = e.alternates!;
      expect(Object.values(alt), e.url).toContain(e.url);
      for (const [code, href] of Object.entries(alt)) {
        const other = byUrl.get(href);
        expect(other, `${e.url} → ${code} ${href}`).toBeDefined();
        expect(other!.alternates, href).toEqual(alt);
      }
      if (alt.de) expect(alt["x-default"]).toBe(alt.de);
      else expect(alt["x-default"]).toBeUndefined();
    }
    const delivery = byUrl.get(`${SITE}/en/send-flowers-vienna`)!.alternates!;
    expect(delivery.de).toBe(`${SITE}/blumenversand-wien`);
    expect(delivery.tr).toBe(`${SITE}/tr/viyanaya-cicek-gonder`);
    expect([delivery.bs, delivery.hr, delivery.sr]).toEqual(Array(3).fill(`${SITE}/bks/dostava-cvijeca-bec`));
    expect(byUrl.get(`${SITE}/en/send-flowers-from-abroad`)!.alternates!.de).toBeUndefined();
    // Pages without an equivalent (German birthday page, culture-specific days) keep no hreflang.
    expect(byUrl.get(`${SITE}/blumen-zum-geburtstag`)?.alternates).toBeUndefined();
    expect(byUrl.get(`${SITE}/tr/anneler-gunu-cicek`)?.alternates).toBeUndefined();
    // A group member that fails the gate drops out on every other member, too.
    const en = landingFor("en").map((p) => (p.slug === "send-flowers-vienna" ? { ...p, sections: [{ heading: "x", paragraphs: ["[…]"], placeholder: true }] } : p));
    const list = buildSitemapEntries(data({ landingPages: { ...data().landingPages, en } }), locales);
    const de = list.find((x) => x.url === `${SITE}/blumenversand-wien`)!;
    expect(de.alternates?.en).toBeUndefined();
    expect(de.alternates?.tr).toBe(`${SITE}/tr/viyanaya-cicek-gonder`);
  });

  it("leaves out utility, noindex and empty pages", () => {
    const paths = urls.map((u) => u.slice(SITE.length));
    for (const route of [routes.cart, routes.checkout, routes.account, routes.search, routes.tracking]) {
      for (const l of locales) expect(paths, `${l} ${route}`).not.toContain(localizePath(l, route));
    }
    // Subscription page only when the subscription is switched on.
    expect(paths).not.toContain(routes.subscription);
    expect(buildSitemapEntries(data({ subscriptionEnabled: true }), locales).map((e) => e.url)).toContain(`${SITE}${routes.subscription}`);
    // Thin categories and occasions (indexability gate: too few products) are noindex and stay out.
    const active = products.filter((p) => p.active);
    const gate = evaluateListings(active, categories, occasions);
    for (const c of categories.filter((c) => c.slug !== "alle")) {
      expect(paths.includes(routes.category(c.slug)), c.slug).toBe(gate.get(listingKey("category", c.slug))!.indexable);
    }
    for (const o of occasions) expect(paths.includes(routes.occasion(o.slug)), o.slug).toBe(gate.get(listingKey("occasion", o.slug))!.indexable);
    expect(paths).not.toContain("/blumen/alle");
    expect(paths).not.toContain("/blumen/bestseller");
    expect(paths).not.toContain("/anlaesse/geburt");
    expect(paths).toContain("/anlaesse/geburtstag");
    // Inactive products stay out.
    for (const p of products.filter((p) => !p.active)) expect(paths).not.toContain(routes.product(p.slug));
  });

  it("keeps legal texts German only", () => {
    for (const legal of [routes.legal.imprint, routes.legal.terms, routes.legal.withdrawalForm]) {
      expect(urls.filter((u) => u.endsWith(legal))).toEqual([`${SITE}${legal}`]);
    }
    expect(buildSitemapEntries(data({ legalPaths: [] }), locales).some((e) => e.url === `${SITE}${routes.legal.imprint}`)).toBe(false);
  });

  it("writes image URLs with exactly one host", () => {
    const imgs = entries.flatMap((e) => e.images ?? []);
    expect(imgs.length).toBeGreaterThan(0);
    for (const src of imgs) expect(src, src).toMatch(/^https:\/\/[^/]+\/(?!https?:)/);
    const sample = products.find((p) => p.active)!;
    const remote = buildSitemapEntries(data({
      products: [{ ...sample, images: [{ ...sample.images[0], src: "https://cdn.example.org/x.jpg" }] }],
    }), ["de"]);
    expect(remote.flatMap((e) => e.images ?? [])).toEqual(["https://cdn.example.org/x.jpg"]);
  });
});

describe("sitemap split", () => {
  const groups = groupSitemapEntries(entries, locales);

  it("splits by language and page type, every child well below the protocol limits", () => {
    expect([...groups.keys()].slice(0, 3)).toEqual(["de-core", "de-products", "de-landing"]);
    for (const l of locales) expect(groups.has(`${l}-core`), l).toBe(true);
    let count = 0;
    for (const [group, list] of groups) {
      expect(list.length, group).toBeLessThan(50_000);
      expect(Buffer.byteLength(renderUrlset(list)), group).toBeLessThan(50 * 1024 * 1024);
      for (const e of list) expect(e.group).toBe(group);
      count += list.length;
    }
    expect(count).toBe(entries.length);
  });

  it("renders a sitemap index of absolute child URLs that the file parser accepts", () => {
    const xml = renderSitemapIndex(`${SITE}/`, [...groups.keys()]);
    expect(xml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    for (const g of groups.keys()) {
      expect(xml).toContain(`<loc>${SITE}${childSitemapPath(g)}</loc>`);
      expect(parseSitemapFile(`${g}.xml`)).toBe(g);
    }
    expect(parseSitemapFile("../etc.xml")).toBeNull();
    expect(parseSitemapFile("de-core")).toBeNull();
    expect(parseSitemapFile("de-other.xml")).toBeNull();
  });

  it("renders valid urlset XML with hreflang links and escaped URLs", () => {
    const xml = renderUrlset(groups.get("en-core")!);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain(`<loc>${SITE}/en/flowers</loc>`);
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/blumen" />`);
    expect((xml.match(/<url>/g) ?? []).length).toBe((xml.match(/<\/url>/g) ?? []).length);
    expect(renderUrlset([{ url: `${SITE}/a?b=1&c=2`, group: "de-core", changeFrequency: "weekly", priority: 0.5 }])).toContain("<loc>https://blumora.at/a?b=1&amp;c=2</loc>");
  });
});

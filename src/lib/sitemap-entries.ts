/**
 * Sitemap entries as pure data, split into child sitemaps by language and page type
 * (`de-core`, `de-products`, `de-landing`, `en-core`, …). /sitemap.xml is a sitemap index
 * (src/app/sitemap.xml/route.ts), each group is served at /sitemaps/{group}.xml
 * (src/app/sitemaps/[file]/route.ts). Split this way, Search Console shows indexing per
 * language and page type.
 *
 * Only indexable URLs: categories, occasions and topic pages pass the same quality gate as their
 * robots meta (src/lib/seo/indexability.ts – enough products, no placeholder, no duplicate …),
 * no placeholder legal pages, no utility pages (tracking, cart, checkout, account, search). `lastmod` is left out on purpose – the content has no
 * reliable change dates, and "now" on every URL teaches crawlers to ignore the field.
 *
 * Pure – the data comes from src/lib/sitemap-data.ts; unit-tested in tests/unit/sitemap.test.ts.
 */
import type { Category, LandingPage, Occasion, Product } from "@/types";
import { evaluateLandingPages, evaluateListings, listingKey } from "@/lib/seo/indexability";
import { routes } from "@/lib/urls";
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { landingLanguageAlternates } from "@/lib/landing-hreflang";
import { isPressLocale } from "@/lib/press-page";

export type ChangeFrequency = "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
export type SitemapKind = "core" | "products" | "landing";

export interface SitemapEntry {
  url: string;
  /** Child sitemap: `{locale}-{kind}`. */
  group: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  /** hreflang map (code → absolute URL), identical for every language version of a page. */
  alternates?: Record<string, string>;
  images?: string[];
}

export interface SitemapData {
  siteUrl: string;
  products: Product[];
  categories: Category[];
  occasions: Occasion[];
  /** Topic pages per language (German under "de"). */
  landingPages: Partial<Record<Locale, LandingPage[]>>;
  /** German paths of the legal CMS pages that hold real content (placeholders already removed). */
  legalPaths: string[];
  subscriptionEnabled: boolean;
  /** The press page holds real content (src/lib/press-page.ts) – listed in its translated languages. */
  pressPage?: boolean;
}

const STATIC_PAGES: { path: string; priority: number; changeFrequency: ChangeFrequency }[] = [
  { path: routes.extras, priority: 0.6, changeFrequency: "weekly" },
  { path: routes.giftFinder, priority: 0.6, changeFrequency: "monthly" },
  { path: routes.delivery, priority: 0.7, changeFrequency: "monthly" },
  { path: routes.business, priority: 0.5, changeFrequency: "monthly" },
  { path: routes.reminder, priority: 0.4, changeFrequency: "yearly" },
  { path: routes.about, priority: 0.5, changeFrequency: "monthly" },
  { path: routes.contact, priority: 0.5, changeFrequency: "yearly" },
  { path: routes.customRequest, priority: 0.5, changeFrequency: "yearly" },
  { path: routes.faq, priority: 0.6, changeFrequency: "monthly" },
];

export const sitemapGroup = (locale: Locale, kind: SitemapKind) => `${locale}-${kind}`;

/** A topic page with an unfinished (placeholder) section is never listed (also a hard criterion of the gate). */
export function isListableLandingPage(page: LandingPage) {
  return !page.sections.some((s) => s.placeholder);
}

export function buildSitemapEntries(data: SitemapData, locales: readonly Locale[]): SitemapEntry[] {
  const base = data.siteUrl.replace(/\/$/, "");
  const abs = (path: string) => `${base}${path}`;
  const absMedia = (src: string) => (/^https?:\/\//.test(src) ? src : abs(src.startsWith("/") ? src : `/${src}`));
  const active = data.products.filter((p) => p.active);
  // Same verdicts as the robots meta of /blumen/x and /anlaesse/x.
  const listings = evaluateListings(active, data.categories, data.occasions);
  const listable = (kind: "category" | "occasion", slug: string) => listings.get(listingKey(kind, slug))?.indexable === true;

  type Page = Omit<SitemapEntry, "url" | "group" | "alternates"> & { path: string; kind: SitemapKind };

  /** One entry per language, each listing all language versions (hreflang) plus x-default → German. */
  const everyLanguage = (page: Page, langs: readonly Locale[]): SitemapEntry[] => {
    const { path, kind, ...rest } = page;
    const alternates: Record<string, string> | undefined = langs.length > 1 ? {} : undefined;
    if (alternates) {
      for (const l of langs) for (const code of LOCALE_INFO[l].hreflang) alternates[code] = abs(localizePath(l, path));
      if (langs.includes(DEFAULT_LOCALE)) alternates["x-default"] = abs(path);
    }
    return langs.map((l) => ({ ...rest, url: abs(localizePath(l, path)), group: sitemapGroup(l, kind), ...(alternates && { alternates }) }));
  };

  const translated: Page[] = [
    { path: routes.home, kind: "core", changeFrequency: "daily", priority: 1 },
    { path: routes.shop, kind: "core", changeFrequency: "daily", priority: 0.9 },
    { path: routes.occasions, kind: "core", changeFrequency: "weekly", priority: 0.8 },
    ...data.categories
      .filter((c) => c.slug !== "alle" && listable("category", c.slug))
      .map((c): Page => ({ path: routes.category(c.slug), kind: "core", changeFrequency: "weekly", priority: 0.8 })),
    ...data.occasions.filter((o) => listable("occasion", o.slug)).map((o): Page => ({ path: routes.occasion(o.slug), kind: "core", changeFrequency: "weekly", priority: 0.8 })),
    ...STATIC_PAGES.map((s): Page => ({ path: s.path, kind: "core", changeFrequency: s.changeFrequency, priority: s.priority })),
    ...active.map((p): Page => ({
      path: routes.product(p.slug), kind: "products", changeFrequency: "weekly", priority: 0.7,
      images: p.images.slice(0, 3).map((i) => absMedia(i.src)),
    })),
  ];

  // German only: legal texts (other languages show the German text, noindex), the
  // withdrawal form and the subscription page.
  const germanOnly: Page[] = [
    ...(data.subscriptionEnabled ? [{ path: routes.subscription, kind: "core" as const, changeFrequency: "monthly" as const, priority: 0.6 }] : []),
    { path: routes.legal.withdrawalForm, kind: "core", changeFrequency: "yearly", priority: 0.2 },
    ...data.legalPaths.map((path): Page => ({ path, kind: "core", changeFrequency: "yearly", priority: 0.2 })),
  ];

  // Topic pages exist per language with their own slug (/blumenversand-wien, /en/send-flowers-vienna):
  // one entry each. Only pages that pass the gate (the same verdict as their robots meta).
  // Equivalent pages of other languages (delivery hub, same day, …: src/lib/landing-hreflang.ts)
  // get the same hreflang set as on the page itself; all others have none.
  const listedLanding = new Map(locales.map((l) => {
    const pages = data.landingPages[l] ?? [];
    const verdicts = evaluateLandingPages(pages, { locale: l, products: active, categories: data.categories, liveLocales: locales });
    return [l, new Set(pages.filter((p) => isListableLandingPage(p) && verdicts.get(p.slug)?.indexable).map((p) => p.slug))] as const;
  }));
  const isListed = (l: Locale, slug: string) => listedLanding.get(l)?.has(slug) === true;
  const landing: SitemapEntry[] = locales.flatMap((l) => (data.landingPages[l] ?? []).filter((p) => isListed(l, p.slug)).map((p): SitemapEntry => {
    const languages = landingLanguageAlternates(l, p.slug, isListed, locales);
    return {
      url: abs(localizePath(l, `/${p.slug}`)),
      group: sitemapGroup(l, "landing"),
      changeFrequency: "monthly",
      priority: l === DEFAULT_LOCALE ? 0.6 : 0.7,
      ...(languages && { alternates: Object.fromEntries(Object.entries(languages).map(([code, path]) => [code, abs(path)])) }),
    };
  }));

  // Press page: only the languages it is translated into (the others are noindex).
  const pressLocales = locales.filter(isPressLocale);
  const press = data.pressPage && pressLocales.length
    ? everyLanguage({ path: routes.press, kind: "core", changeFrequency: "monthly", priority: 0.3 }, pressLocales)
    : [];

  return [
    ...translated.flatMap((p) => everyLanguage(p, locales)),
    ...(locales.includes(DEFAULT_LOCALE) ? germanOnly.flatMap((p) => everyLanguage(p, [DEFAULT_LOCALE])) : []),
    ...press,
    ...landing,
  ];
}

/** Child sitemaps in a stable order: languages as configured, then core → products → landing. */
export function groupSitemapEntries(entries: SitemapEntry[], locales: readonly Locale[]): Map<string, SitemapEntry[]> {
  const out = new Map<string, SitemapEntry[]>();
  for (const l of locales) for (const kind of ["core", "products", "landing"] as const) {
    const list = entries.filter((e) => e.group === sitemapGroup(l, kind));
    if (list.length) out.set(sitemapGroup(l, kind), list);
  }
  return out;
}

/** Public path of a child sitemap. */
export const childSitemapPath = (group: string) => `/sitemaps/${group}.xml`;

/** `de-core.xml` → `de-core`; `null` for anything that is not a well-formed group file name. */
export function parseSitemapFile(file: string): string | null {
  const m = /^([a-z]{2,3}-(?:core|products|landing))\.xml$/.exec(file);
  return m ? m[1] : null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function renderUrlset(entries: SitemapEntry[]): string {
  const urls = entries.map((e) => {
    const parts = [
      `<loc>${esc(e.url)}</loc>`,
      `<changefreq>${e.changeFrequency}</changefreq>`,
      `<priority>${e.priority}</priority>`,
      ...Object.entries(e.alternates ?? {}).map(([code, href]) => `<xhtml:link rel="alternate" hreflang="${esc(code)}" href="${esc(href)}" />`),
      ...(e.images ?? []).map((src) => `<image:image><image:loc>${esc(src)}</image:loc></image:image>`),
    ];
    return `<url>\n${parts.map((p) => `  ${p}`).join("\n")}\n</url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

export function renderSitemapIndex(siteUrl: string, groups: string[]): string {
  const base = siteUrl.replace(/\/$/, "");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...groups.map((g) => `<sitemap><loc>${esc(`${base}${childSitemapPath(g)}`)}</loc></sitemap>`),
    "</sitemapindex>",
    "",
  ].join("\n");
}

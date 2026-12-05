import "server-only";
import { getAllProducts, getCategories, getLandingPages, getOccasions, getPageBySlug, getSettings } from "@/lib/cms";
import { isPlaceholderPage } from "@/components/content/cms-page";
import { routes } from "@/lib/urls";
import { liveLocales, type Locale } from "@/i18n/config";
import { buildSitemapEntries, groupSitemapEntries, type SitemapData, type SitemapEntry } from "@/lib/sitemap-entries";
import { PRESS_SLUG } from "@/lib/press-page";

/** CMS pages that are only listed once they hold real content (no operator placeholders). */
const LEGAL_PAGES: { slug: string; path: string }[] = [
  { slug: "impressum", path: routes.legal.imprint },
  { slug: "datenschutz", path: routes.legal.privacy },
  { slug: "agb", path: routes.legal.terms },
  { slug: "widerruf", path: routes.legal.withdrawal },
];

/** Everything the sitemap needs, read through the CMS layer (German data; translations keep slugs). */
export async function loadSitemapData(locales: readonly Locale[] = liveLocales()): Promise<SitemapData> {
  const [settings, products, categories, occasions, landing, legal, press] = await Promise.all([
    getSettings(), getAllProducts(), getCategories(), getOccasions(),
    Promise.all(locales.map(async (l) => [l, await getLandingPages(l)] as const)),
    Promise.all(LEGAL_PAGES.map(async (p) => ({ ...p, page: await getPageBySlug(p.slug) }))),
    getPageBySlug(PRESS_SLUG),
  ]);
  return {
    siteUrl: settings.seo.siteUrl,
    products,
    categories,
    occasions,
    landingPages: Object.fromEntries(landing),
    legalPaths: legal.filter((p) => p.page && !isPlaceholderPage(p.page)).map((p) => p.path),
    subscriptionEnabled: Boolean(settings.subscriptionEnabled),
    pressPage: Boolean(press && !isPlaceholderPage(press)),
  };
}

export async function loadSitemaps(): Promise<{ siteUrl: string; groups: Map<string, SitemapEntry[]> }> {
  const locales = liveLocales();
  const data = await loadSitemapData(locales);
  return { siteUrl: data.siteUrl, groups: groupSitemapEntries(buildSitemapEntries(data, locales), locales) };
}

export const SITEMAP_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
};

import "server-only";
import { cache } from "react";
import { getAllProducts, getCategories, getLandingPages, getOccasions } from "@/lib/cms";
import { liveLocales } from "@/i18n/config";
import { evaluateLandingPages, evaluateListings, listingKey, type ListingKind, type Verdict } from "@/lib/seo/indexability";

/**
 * Indexability verdicts for the routes' robots meta (generateMetadata), read through the CMS
 * layer. German data on purpose: the gate looks at slugs, filters and product attributes, which
 * do not change with the language. Cached per request.
 */
export const getLandingVerdicts = cache(async (locale: string): Promise<Map<string, Verdict>> => {
  const [pages, products, categories] = await Promise.all([getLandingPages(locale), getAllProducts(), getCategories()]);
  return evaluateLandingPages(pages, { locale, products, categories, liveLocales: liveLocales() });
});

const getListingVerdicts = cache(async (): Promise<Map<string, Verdict>> => {
  const [products, categories, occasions] = await Promise.all([getAllProducts(), getCategories(), getOccasions()]);
  return evaluateListings(products, categories, occasions);
});

/** True when the topic page passes the gate (unknown slugs: false). */
export async function isLandingIndexable(locale: string, slug: string): Promise<boolean> {
  return (await getLandingVerdicts(locale)).get(slug)?.indexable ?? false;
}

/** True when the category / occasion listing passes the gate (unknown slugs: false). */
export async function isListingIndexable(kind: ListingKind, slug: string): Promise<boolean> {
  return (await getListingVerdicts()).get(listingKey(kind, slug))?.indexable ?? false;
}

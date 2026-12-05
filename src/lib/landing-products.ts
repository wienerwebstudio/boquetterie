import type { Category, LandingPage, Product } from "@/types";
import { applyFilter, sortProducts } from "@/lib/catalog";

export type LandingFilter = LandingPage["productFilter"];

/**
 * Keeps the order but prefers variety: at most `max` products per category first, then the
 * skipped ones in their original order (so the list never gets shorter, only more mixed).
 */
export function diversifyByCategory<T extends Pick<Product, "category">>(list: T[], max?: number): T[] {
  if (!max || max < 1) return list;
  const count = new Map<string, number>();
  const first: T[] = [];
  const later: T[] = [];
  for (const p of list) {
    const n = count.get(p.category) ?? 0;
    if (n < max) {
      first.push(p);
      count.set(p.category, n + 1);
    } else later.push(p);
  }
  return [...first, ...later];
}

/**
 * The products a topic page (/[slug]) shows – the single source for the page, the
 * indexability gate (src/lib/seo/indexability.ts) and the tests. Pure.
 *
 * Order: pinned products (active ones, in the given order), then the filter hits sorted by
 * `sort`, diversified by category when `diversify` is set, cut to `limit` (default 8).
 */
export function landingProducts(filter: LandingFilter, products: Product[], categories: Category[]): Product[] {
  const f = filter ?? {};
  const hits = sortProducts(
    applyFilter(products, {
      occasions: f.occasions, category: f.category, colors: f.colors, seasons: f.seasons,
      sameDayOnly: f.sameDayOnly, maxPrice: f.maxPrice,
    }, categories),
    f.sort ?? (f.sameDayOnly ? "bestseller" : "recommended"),
  );
  const pinned = [...new Set(f.pin ?? [])]
    .map((slug) => products.find((p) => p.slug === slug && p.active))
    .filter((p): p is Product => Boolean(p));
  const rest = hits.filter((p) => !pinned.includes(p));
  return [...pinned, ...diversifyByCategory(rest, f.diversify)].slice(0, f.limit ?? 8);
}

/**
 * Indexability gate for listing-type pages: topic pages (/[slug], every language),
 * categories (/blumen/x) and occasions (/anlaesse/x). One pure rule set, enforced in exactly
 * three places – the robots meta of those routes (generateMetadata), the sitemap
 * (src/lib/sitemap-entries.ts) and the unit tests (tests/unit/indexability.test.ts).
 *
 * HARD criteria → `noindex,follow` and left out of the sitemap. The URL keeps working and stays
 * linked; as soon as the data is good again (e.g. more products), the page comes back by itself.
 *   few-products     fewer than MIN_PRODUCTS orderable products shown
 *   placeholder      a section marked as placeholder, or "[…]" in the text
 *   locale-not-live  language not live (yet)
 *   untranslated     required text empty, or a non-German page that is mostly German
 *   duplicate        same products AND largely the same text as an earlier page of the language
 *
 * SOFT criteria → stay indexable; the tests ratchet them against a baseline
 * (tests/unit/fixtures/seo-soft-baseline.json) so no new page adds to them:
 *   below-target     fewer than TARGET_PRODUCTS products shown
 *   thin-text        fewer than MIN_UNIQUE_WORDS words of own text (headline, intro, sections)
 *   same-products    product overlap ≥ DUP_PRODUCT_JACCARD with an earlier page of the language
 *   listing-overlap  filter is one occasion or one category only (= /anlaesse/x or /blumen/x),
 *                    or a category and an occasion list exactly the same products
 *
 * See docs/seo/INDEXIERBARKEIT.md. Isomorphic, no I/O.
 */
import type { Category, LandingPage, Occasion, Product } from "@/types";
import { applyFilter, isPricePending, matchesCategory } from "@/lib/catalog";
import { landingProducts } from "@/lib/landing-products";

export const MIN_PRODUCTS = 4;
export const TARGET_PRODUCTS = 6;
export const MIN_UNIQUE_WORDS = 250;
export const DUP_PRODUCT_JACCARD = 0.75;
export const DUP_TEXT_JACCARD = 0.5;
/** Share of unambiguously German words above which a non-German page counts as untranslated. */
export const GERMAN_WORD_SHARE = 0.03;

export type HardCode = "few-products" | "placeholder" | "locale-not-live" | "untranslated" | "duplicate";
export type SoftCode = "below-target" | "thin-text" | "same-products" | "listing-overlap";
export interface Reason<C extends string = HardCode | SoftCode> { code: C; detail: string }

export interface Verdict {
  indexable: boolean;
  hard: Reason<HardCode>[];
  soft: Reason<SoftCode>[];
  /** Products the page shows (topic pages: the grid; listings: the unfiltered list). */
  shown: Product[];
}

/** Shown and actually orderable: active, priced, not sold out (stock null = unlimited). */
export function isOrderable(p: Product) {
  return p.active && !isPricePending(p) && (p.stock === null || p.stock === undefined || p.stock > 0);
}

/* ---------------- text helpers ---------------- */

/**
 * Words that only German uses. Deliberately not: die/in/an/so (other languages), der (da/no
 * "there"), mit (hu "what"), Strauss (the composer, in every language).
 */
const GERMAN_ONLY = new Set(["und", "das", "für", "nicht", "wir", "eine", "wird", "sind", "auch", "oder", "bei", "strauß", "lieferung", "blumen"]);

export function words(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Share of German-only words in a text (0 for an empty text). */
export function germanShare(text: string): number {
  const w = words(text);
  return w.length ? w.filter((x) => GERMAN_ONLY.has(x)).length / w.length : 0;
}

/** Own text of a topic page: headline, intro and sections (FAQ answers are shared, not counted). */
export function ownText(page: LandingPage): string {
  return [page.headline, page.intro, ...page.sections.flatMap((s) => [s.heading ?? "", ...s.paragraphs])].join(" ");
}

/** Every text of the page, for the placeholder and language checks. */
function allText(page: LandingPage): string {
  return [page.title, ownText(page), page.seo?.title ?? "", page.seo?.description ?? ""].join(" ");
}

function shingles(text: string, n = 4): Set<string> {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}

export function jaccard<T>(a: Set<T>, b: Set<T>): number {
  if (!a.size && !b.size) return 0;
  let both = 0;
  for (const x of a) if (b.has(x)) both++;
  return both / (a.size + b.size - both);
}

const slugSet = (list: Product[]) => new Set(list.map((p) => p.slug));
const round = (n: number) => Math.round(n * 100) / 100;

/* ---------------- topic pages ---------------- */

export interface LandingContext {
  locale: string;
  products: Product[];
  categories: Category[];
  /** All topic pages of the same language (the page itself included), in content order. */
  siblings: LandingPage[];
  liveLocales: readonly string[];
}

/** Listing path a topic page's filter is equivalent to, or null when it narrows further. */
export function overlappingListing(filter: LandingPage["productFilter"]): string | null {
  const f = filter ?? {};
  const narrowed = Boolean(f.colors?.length || f.seasons?.length || f.sameDayOnly || f.maxPrice !== undefined || f.pin?.length || f.diversify || f.sort);
  if (narrowed) return null;
  if (f.category && !f.occasions?.length) return `/blumen/${f.category}`;
  if (!f.category && f.occasions?.length === 1) return `/anlaesse/${f.occasions[0]}`;
  return null;
}

export function evaluateLanding(page: LandingPage, ctx: LandingContext): Verdict {
  const hard: Reason<HardCode>[] = [];
  const soft: Reason<SoftCode>[] = [];
  const shown = landingProducts(page.productFilter, ctx.products, ctx.categories);
  const orderable = shown.filter(isOrderable).length;

  // H1 – enough real products.
  if (orderable < MIN_PRODUCTS) hard.push({ code: "few-products", detail: `${orderable} < ${MIN_PRODUCTS}` });
  // H2 – unfinished content.
  if (page.sections.some((s) => s.placeholder) || /\[(…|\.\.\.)\]/.test(allText(page))) hard.push({ code: "placeholder", detail: "placeholder section or […]" });
  // H3 – language.
  if (!ctx.liveLocales.includes(ctx.locale)) hard.push({ code: "locale-not-live", detail: ctx.locale });
  const required: [string, string | undefined][] = [
    ["title", page.title], ["headline", page.headline], ["intro", page.intro],
    ["seo.title", page.seo?.title], ["seo.description", page.seo?.description],
  ];
  const empty = required.filter(([, v]) => !v?.trim()).map(([k]) => k);
  if (empty.length) hard.push({ code: "untranslated", detail: `empty: ${empty.join(", ")}` });
  if (ctx.locale !== "de") {
    const share = germanShare(allText(page));
    if (share > GERMAN_WORD_SHARE) hard.push({ code: "untranslated", detail: `German words ${round(share)}` });
  }

  // H4 / S3 – compared with the pages before it in the same language (the earlier page keeps its place).
  const own = slugSet(shown);
  const at = ctx.siblings.findIndex((p) => p.slug === page.slug);
  const earlier = at === -1 ? ctx.siblings.filter((p) => p.slug !== page.slug) : ctx.siblings.slice(0, at);
  let worst: { slug: string; products: number } | null = null;
  for (const other of earlier) {
    const theirs = slugSet(landingProducts(other.productFilter, ctx.products, ctx.categories));
    const products = jaccard(own, theirs);
    if (products === 1 && own.size > 0) {
      const text = jaccard(shingles(ownText(page)), shingles(ownText(other)));
      if (text >= DUP_TEXT_JACCARD) hard.push({ code: "duplicate", detail: `${other.slug} (text ${round(text)})` });
    }
    if (products >= DUP_PRODUCT_JACCARD && (!worst || products > worst.products)) worst = { slug: other.slug, products };
  }

  // Soft criteria.
  if (shown.length < TARGET_PRODUCTS) soft.push({ code: "below-target", detail: `${shown.length} < ${TARGET_PRODUCTS}` });
  const wordCount = words(ownText(page)).length;
  if (wordCount < MIN_UNIQUE_WORDS) soft.push({ code: "thin-text", detail: `${wordCount} < ${MIN_UNIQUE_WORDS}` });
  if (worst) soft.push({ code: "same-products", detail: `${worst.slug} (${round(worst.products)})` });
  const listing = overlappingListing(page.productFilter);
  if (listing) soft.push({ code: "listing-overlap", detail: listing });

  return { indexable: hard.length === 0, hard, soft, shown };
}

/** Verdicts for all topic pages of one language, by slug. */
export function evaluateLandingPages(pages: LandingPage[], ctx: Omit<LandingContext, "siblings">): Map<string, Verdict> {
  return new Map(pages.map((p) => [p.slug, evaluateLanding(p, { ...ctx, siblings: pages })]));
}

/* ---------------- categories & occasions ---------------- */

export type ListingKind = "category" | "occasion";
export const listingKey = (kind: ListingKind, slug: string) => `${kind}:${slug}`;

/** Products of the unfiltered listing – the same rule as the shop listing (src/components/shop/product-results.tsx). */
export function listingProducts(kind: ListingKind, slug: string, products: Product[], categories: Category[]): Product[] {
  if (kind === "category") {
    const category = categories.find((c) => c.slug === slug);
    if (!category) return [];
    return products.filter((p) => p.active && matchesCategory(p, category));
  }
  return applyFilter(products, { occasions: [slug] }, categories);
}

export function evaluateListing(kind: ListingKind, slug: string, products: Product[], categories: Category[]): Verdict {
  const shown = listingProducts(kind, slug, products, categories);
  const orderable = shown.filter(isOrderable).length;
  const hard: Reason<HardCode>[] = orderable < MIN_PRODUCTS ? [{ code: "few-products", detail: `${orderable} < ${MIN_PRODUCTS}` }] : [];
  const soft: Reason<SoftCode>[] = shown.length < TARGET_PRODUCTS ? [{ code: "below-target", detail: `${shown.length} < ${TARGET_PRODUCTS}` }] : [];
  return { indexable: hard.length === 0, hard, soft, shown };
}

/**
 * Verdicts for every category and occasion (key `category:x` / `occasion:x`). An occasion that
 * lists exactly the same products as a category gets the soft `listing-overlap` (one of the two
 * should be the primary URL for the query – see docs/seo/KEYWORD-MAPPING.md).
 */
export function evaluateListings(products: Product[], categories: Category[], occasions: Pick<Occasion, "slug">[]): Map<string, Verdict> {
  const out = new Map<string, Verdict>();
  for (const c of categories) out.set(listingKey("category", c.slug), evaluateListing("category", c.slug, products, categories));
  for (const o of occasions) {
    const v = evaluateListing("occasion", o.slug, products, categories);
    const own = slugSet(v.shown);
    const twin = own.size > 0 && categories.find((c) => {
      const cv = out.get(listingKey("category", c.slug));
      return cv && jaccard(own, slugSet(cv.shown)) === 1;
    });
    if (twin) v.soft.push({ code: "listing-overlap", detail: `/blumen/${twin.slug}` });
    out.set(listingKey("occasion", o.slug), v);
  }
  return out;
}

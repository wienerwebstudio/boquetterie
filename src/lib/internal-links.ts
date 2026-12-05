/**
 * Internal link modules (docs/seo/INTERNAL-LINKING.md §3): which pages a page links to.
 *
 * Pure – no I/O, no "server-only". Every function gets ready data (topic pages of the language,
 * products, occasions, categories, `today` as YYYY-MM-DD) and returns only pages that exist.
 * Anchors are the human-written page titles or the translated occasion / category names, never
 * generated promises. `href` is the German path (as `routes.*`); `<Link>` localizes it.
 * Callers pass topic pages that already passed the indexability gate, so no link module hands
 * link equity to a noindex page.
 */
import type { Category, LandingPage, Occasion, Product } from "@/types";
import { routes } from "@/lib/urls";
import { pageKind } from "@/lib/landing-links";
import { LANDING_TOPICS, inSeason, topicOf, topicPage, type LandingTopic } from "@/lib/landing-topics";
import { COLOR_OPTIONS } from "@/lib/catalog";

export interface LinkItem {
  href: string;
  label: string;
  /** Stable React key / test id. */
  key: string;
}

const ready = (p: LandingPage) => !p.sections.some((s) => s.placeholder);
const pageLink = (p: LandingPage): LinkItem => ({ href: `/${p.slug}`, label: p.title, key: p.slug });

/** Seasonal pages are only suggested inside their window; all other pages always. */
function pageInSeason(p: LandingPage, locale: string, today: string) {
  const topic = topicOf(locale, p.slug);
  return topic ? inSeason(topic, today) : true;
}

/* ------------------------------------------------------------------ home page */

/** Core topics of the home page per language (in this order). */
const HOME_TOPICS: Record<string, LandingTopic[]> = {
  de: ["delivery", "same-day", "weekend", "roses", "birthday", "budget"],
  en: ["delivery", "same-day", "from-abroad", "roses", "funeral", "hotel"],
};
const HOME_TOPICS_DEFAULT: LandingTopic[] = ["delivery", "same-day", "from-abroad", "roses", "funeral", "florist"];

/** Which in-season topic gets the seasonal slot first. */
const SEASON_PRIORITY: LandingTopic[] = [
  "christmas", "new-year", "valentines", "mothers-day", "easter", "fathers-day", "womens-day", "advent",
  "autumn", "school-end", "care-day", "galentines", "friendship-day", "nikolo", "christmas-party",
];

/**
 * Topic pages linked from the home page of a language: the core topics (delivery hub and same
 * day first) plus one seasonal slot – the first in-season topic with a page in this language
 * replaces the last core link (e.g. DE in December: "Blumen zu Weihnachten"). Pages that do not
 * exist or have a placeholder section are skipped; if fewer than 4 remain, the first pages of the
 * language fill up (by convention the core pages of a content file come first).
 */
export function homeTopicLinks(pages: LandingPage[], locale: string, today: string, max = 6): LinkItem[] {
  const usable = pages.filter(ready);
  const picked: LandingPage[] = [];
  const add = (p: LandingPage | undefined) => { if (p && !picked.includes(p)) picked.push(p); };
  for (const t of HOME_TOPICS[locale] ?? HOME_TOPICS_DEFAULT) add(topicPage(usable, t, locale));
  for (const p of usable) if (picked.length < 4) add(p);

  const seasonal = SEASON_PRIORITY.filter((t) => inSeason(t, today)).map((t) => topicPage(usable, t, locale)).find(Boolean);
  let list = picked.slice(0, max);
  if (seasonal && !list.includes(seasonal)) list = list.length >= max ? [...list.slice(0, max - 1), seasonal] : [...list, seasonal];
  return list.map(pageLink);
}

/** Delivery topics linked from /lieferung (in this order). */
const DELIVERY_PAGE_TOPICS: LandingTopic[] = ["delivery", "same-day", "weekend", "evening", "hospital", "hotel", "from-abroad", "free-delivery", "florist"];

/**
 * Topic pages linked from the delivery info page: hub, same day (only while same-day delivery is
 * switched on), weekend, evening, hospital, hotel, from abroad … – whatever exists in the language.
 */
export function deliveryPageLinks(pages: LandingPage[], locale: string, opts: { sameDayEnabled: boolean }, max = 6): LinkItem[] {
  const usable = pages.filter(ready);
  return DELIVERY_PAGE_TOPICS
    .filter((t) => t !== "same-day" || opts.sameDayEnabled)
    .map((t) => topicPage(usable, t, locale))
    .filter((p): p is LandingPage => Boolean(p))
    .slice(0, max)
    .map(pageLink);
}

/* ------------------------------------------------------- occasion & category pages */

/** Topic pages that are the declared counterpart of a listing (topic table `listings`), in table order. */
function counterpartPages(pages: LandingPage[], locale: string, kind: "occasions" | "categories", slug: string) {
  return (Object.keys(LANDING_TOPICS) as LandingTopic[])
    .filter((t) => LANDING_TOPICS[t].listings?.[kind]?.includes(slug))
    .map((t) => topicPage(pages, t, locale))
    .filter((p): p is LandingPage => Boolean(p));
}

function listingTopicLinks(
  pages: LandingPage[], locale: string, today: string, max: number,
  kind: "occasions" | "categories", matches: (p: LandingPage) => boolean,
  rank: (p: LandingPage) => number[], slug: string,
): LinkItem[] {
  const usable = pages.filter((p) => ready(p) && pageKind(locale, p.slug) !== "delivery" && pageInSeason(p, locale, today));
  const first = counterpartPages(usable, locale, kind, slug);
  const order = new Map(usable.map((p, i) => [p.slug, i]));
  const rest = usable
    .filter((p) => matches(p) && !first.includes(p))
    .sort((a, b) => {
      const ra = rank(a), rb = rank(b);
      for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
      return (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0);
    });
  return [...first, ...rest].slice(0, max).map(pageLink);
}

/**
 * Topic pages for an occasion page (/anlaesse/{slug}): the topic declared as its counterpart
 * (e.g. geburtstag → "Geburtstagsblumen", trauer → the funeral page of the language), then every
 * page whose product filter contains the occasion – fewest occasions and no colour/category
 * restriction first, ties in content order. No delivery pages (e.g. "Gratis Blumenlieferung"),
 * seasonal pages only inside their window.
 */
export function landingLinksForOccasion(pages: LandingPage[], occasionSlug: string, locale: string, today: string, max = 4): LinkItem[] {
  return listingTopicLinks(
    pages, locale, today, max, "occasions",
    (p) => Boolean(p.productFilter.occasions?.includes(occasionSlug)),
    (p) => [p.productFilter.occasions?.length ?? 0, p.productFilter.category || p.productFilter.colors?.length || p.productFilter.seasons?.length ? 1 : 0],
    occasionSlug,
  );
}

/** Same for a category page (/blumen/{slug}): pages whose product filter is that category. */
export function landingLinksForCategory(pages: LandingPage[], categorySlug: string, locale: string, today: string, max = 4): LinkItem[] {
  if (categorySlug === "alle") return [];
  return listingTopicLinks(
    pages, locale, today, max, "categories",
    (p) => p.productFilter.category === categorySlug,
    (p) => [p.productFilter.occasions?.length ?? 0, p.productFilter.colors?.length || p.productFilter.seasons?.length ? 1 : 0],
    categorySlug,
  );
}

/** Share of products that must agree before an occasion and a category count as the same listing. */
const COUNTERPART_SHARE = 0.8;

/**
 * Occasion ↔ category pairs that are practically the same listing: at least 80 % of the
 * occasion's products are in the category AND at least 80 % of the category's products carry the
 * occasion (today only trauer ↔ trauer). Such pairs link each other with a clear anchor.
 * `products`: the active products (request-only bouquets are ignored).
 */
export function occasionCategoryPairs(products: Product[]): { occasion: string; category: string }[] {
  const list = products.filter((p) => p.active && !p.requestOnly);
  const occasions = [...new Set(list.flatMap((p) => p.occasions))];
  const pairs: { occasion: string; category: string }[] = [];
  for (const occasion of occasions) {
    const withOcc = list.filter((p) => p.occasions.includes(occasion));
    const counts = new Map<string, number>();
    for (const p of withOcc) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    for (const [category, n] of counts) {
      const inCat = list.filter((p) => p.category === category);
      if (n / withOcc.length >= COUNTERPART_SHARE && inCat.filter((p) => p.occasions.includes(occasion)).length / inCat.length >= COUNTERPART_SHARE) {
        pairs.push({ occasion, category });
      }
    }
  }
  return pairs;
}

/** Link from an occasion page to its counterpart category (see occasionCategoryPairs), or null. */
export function occasionCounterpart(products: Product[], categories: Category[], occasionSlug: string): (LinkItem & { slug: string }) | null {
  const pair = occasionCategoryPairs(products).find((x) => x.occasion === occasionSlug);
  const category = pair && categories.find((c) => c.slug === pair.category);
  return category ? { href: routes.category(category.slug), label: category.name, key: `category-${category.slug}`, slug: category.slug } : null;
}

/** Link from a category page to its counterpart occasion, or null. */
export function categoryCounterpart(products: Product[], occasions: Occasion[], categorySlug: string): (LinkItem & { slug: string }) | null {
  const pair = occasionCategoryPairs(products).find((x) => x.category === categorySlug);
  const occasion = pair && occasions.find((o) => o.slug === pair.occasion);
  return occasion ? { href: routes.occasion(occasion.slug), label: occasion.name, key: `occasion-${occasion.slug}`, slug: occasion.slug } : null;
}

/** Topic links plus the counterpart listing; the counterpart always keeps a place (max total). */
export function withCounterpart(topics: LinkItem[], counterpart: LinkItem | null, max = 4): LinkItem[] {
  return counterpart ? [...topics.slice(0, max - 1), counterpart] : topics.slice(0, max);
}

/* ---------------------------------------------------------------- topic pages */

/**
 * Parent for the breadcrumb of a topic page (visible and in BreadcrumbList): delivery pages →
 * /lieferung; an occasion page whose filter is exactly one occasion → that occasion; a product
 * page (roses, funeral, budget) with a category → that category. `null` when nothing fits.
 */
export function landingParent(
  page: LandingPage, locale: string, occasions: Occasion[], categories: Category[], deliveryLabel: string,
): { href: string; label: string; listing?: { kind: "occasion" | "category"; slug: string } } | null {
  const kind = pageKind(locale, page.slug);
  const f = page.productFilter;
  if (kind === "delivery") return { href: routes.delivery, label: deliveryLabel };
  if (kind === "occasion" && f.occasions?.length === 1 && !f.category) {
    const o = occasions.find((x) => x.slug === f.occasions?.[0]);
    if (o) return { href: routes.occasion(o.slug), label: o.name, listing: { kind: "occasion", slug: o.slug } };
  }
  if (kind === "product" && f.category && f.category !== "alle") {
    const c = categories.find((x) => x.slug === f.category);
    if (c) return { href: routes.category(c.slug), label: c.name, listing: { kind: "category", slug: c.slug } };
  }
  return null;
}

/* --------------------------------------------------------------- product pages */

/** The product's occasions as links (in the order of `occasions`), max 4. */
export function productOccasionLinks(product: Product, occasions: Occasion[], max = 4): LinkItem[] {
  return occasions
    .filter((o) => product.occasions.includes(o.slug))
    .slice(0, max)
    .map((o) => ({ href: routes.occasion(o.slug), label: o.name, key: `occasion-${o.slug}` }));
}

/**
 * Delivery options that fit a product: the same-day page (only while same-day delivery is on and
 * the product can be made today), the funeral page for funeral pieces, the hospital page for
 * get-well flowers, the weekend page, and always the delivery info page as the last link.
 * Anchors are the page titles – no promise is formulated here.
 */
export function deliveryOptionLinks(
  opts: { product?: Product; pages: LandingPage[]; locale: string; sameDayEnabled: boolean; deliveryLabel: string },
  max = 4,
): LinkItem[] {
  const { product, locale } = opts;
  const usable = opts.pages.filter(ready);
  const topics: LandingTopic[] = [];
  if (opts.sameDayEnabled && (!product || product.sameDayCapable)) topics.push("same-day");
  if (product && (product.category === "trauer" || product.occasions.includes("trauer"))) topics.push("funeral");
  if (product?.occasions.includes("gute-besserung")) topics.push("hospital");
  topics.push("weekend");
  const found = topics.map((t) => topicPage(usable, t, locale)).filter((p): p is LandingPage => Boolean(p));
  return [...found.slice(0, max - 1).map(pageLink), { href: routes.delivery, label: opts.deliveryLabel, key: "delivery" }];
}

/** Slug tokens that only name a colour or a size, e.g. trauerbukett-*rot*, *xxl*-rote-anthurien. */
const VARIANT_TOKENS = new Set([
  ...COLOR_OPTIONS.map((c) => c.value),
  "rote", "pink", "red", "blue", "pastell", "bunt", "gold", "weinrot", "schwarz", "xxl",
]);

/** Product line of a slug: the slug without colour/size tokens, or null when too short to mean anything. */
export function productLine(slug: string): string | null {
  const stem = slug.split("-").filter((t) => !VARIANT_TOKENS.has(t)).join("-");
  return stem.length >= 5 ? stem : null;
}

/**
 * "In anderen Farben": the other products of the same line (same slug without colour/size
 * words, e.g. trauerbukett-rot → trauerbukett-rosa, -weiss …). Active only; request-only
 * bouquets only when the product itself is request-only. Empty when the product has a colour
 * choice of its own, or the line has more than 8 members (then it is not a colour line).
 * Slug-based, so the same in every language.
 */
export function colorSiblings(products: Product[], product: Product, max = 6): Product[] {
  if (product.colorOptions?.length) return [];
  const line = productLine(product.slug);
  if (!line) return [];
  const family = products.filter((p) => p.active && productLine(p.slug) === line && Boolean(p.requestOnly) === Boolean(product.requestOnly));
  if (family.length < 2 || family.length > 8) return [];
  return family
    .filter((p) => p.slug !== product.slug)
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.slug.localeCompare(b.slug))
    .slice(0, max);
}

/** FNV-1a – a small, stable hash so ties are broken differently per product (not always by sortOrder). */
function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const RELATED_COUNT = 4;

function relatedScore(product: Product, p: Product) {
  return (p.category === product.category ? 4 : 0) +
    p.occasions.filter((o) => product.occasions.includes(o)).length * 2 +
    p.styles.filter((s) => product.styles.includes(s)).length +
    (p.bestseller ? 1 : 0);
}

/** Candidates for a product's recommendations, best first (ties: stable hash of both slugs). */
function relatedCandidates(all: Product[], product: Product): { p: Product; s: number }[] {
  const siblings = new Set(colorSiblings(all, product, Infinity).map((p) => p.slug));
  return all
    .filter((p) => p.active && !p.requestOnly && p.slug !== product.slug && !siblings.has(p.slug))
    .map((p) => ({ p, s: relatedScore(product, p), h: fnv1a(`${product.slug}|${p.slug}`) }))
    .sort((a, b) => b.s - a.s || a.h - b.h);
}

const graphCache = new WeakMap<Product[], Map<string, Product[]>>();

/**
 * Recommendations of every active product at once: the best three candidates each, and the
 * fourth place goes first to products nobody recommends yet (to the product that fits them best),
 * then to the next-best candidate. So every orderable product is recommended somewhere.
 */
function relatedGraph(all: Product[]): Map<string, Product[]> {
  const cached = graphCache.get(all);
  if (cached) return cached;
  const sources = all.filter((p) => p.active);
  const cands = new Map(sources.map((p) => [p.slug, relatedCandidates(all, p)]));
  const graph = new Map(sources.map((p) => [p.slug, cands.get(p.slug)!.slice(0, RELATED_COUNT - 1).map((c) => c.p)]));
  const incoming = new Map<string, number>();
  for (const list of graph.values()) for (const p of list) incoming.set(p.slug, (incoming.get(p.slug) ?? 0) + 1);

  const targets = all.filter((p) => p.active && !p.requestOnly && !incoming.get(p.slug)).sort((a, b) => a.slug.localeCompare(b.slug));
  for (const t of targets) {
    let best: { slug: string; s: number; h: number } | null = null;
    for (const src of sources) {
      const list = graph.get(src.slug)!;
      if (list.length >= RELATED_COUNT) continue;
      const c = cands.get(src.slug)!.find((x) => x.p.slug === t.slug);
      if (!c) continue;
      const h = fnv1a(`${src.slug}|${t.slug}`);
      if (!best || c.s > best.s || (c.s === best.s && h < best.h)) best = { slug: src.slug, s: c.s, h };
    }
    if (best) graph.get(best.slug)!.push(t);
  }
  for (const src of sources) {
    const list = graph.get(src.slug)!;
    for (const c of cands.get(src.slug)!) {
      if (list.length >= RELATED_COUNT) break;
      if (!list.includes(c.p)) list.push(c.p);
    }
  }
  graphCache.set(all, graph);
  return graph;
}

/**
 * "Das könnte auch gefallen": same category first, then shared occasions and styles, then
 * bestsellers – never the product itself, never "auf Bestellung", and never a colour sibling
 * (those have their own module). Ties are broken by a stable hash of both slugs, and the last of
 * the four places is used to make sure every orderable product is recommended by at least one
 * other product page (instead of a few products collecting all links).
 */
export function pickRelated(all: Product[], product: Product, limit = RELATED_COUNT): Product[] {
  const fromGraph = limit === RELATED_COUNT && product.active ? relatedGraph(all).get(product.slug) : undefined;
  return fromGraph ?? relatedCandidates(all, product).slice(0, limit).map((c) => c.p);
}

import type { LandingPage } from "@/types";

/**
 * Product filters of topic pages, changed on 2026-12-05 (SEO): pages with a different search
 * intent showed exactly the same eight rose bouquets (delivery hub = same day = from abroad =
 * roses), and the wedding/birth pages of several languages showed only two or three products.
 *
 * Every update names the filter it replaces; it is only applied while the stored filter still
 * equals that value (key order ignored) – a filter changed in the admin is never overwritten.
 * Used by the content migration "2026-12-05-seo-landing-filters" and mirrored in the
 * repository's content/landing-pages*.json.
 */
type Filter = LandingPage["productFilter"];

export interface LandingFilterUpdate {
  /** Language of the page ("de" = document `landing-pages`). `*` = every language. */
  locale: string;
  /** Slug; `*` = every page of the language whose filter equals `from`. */
  slug: string;
  from: Filter;
  to: Filter;
}

/** Same-day pages of every language: cheapest first, at most two per category. */
const SAME_DAY: Pick<LandingFilterUpdate, "from" | "to"> = {
  from: { sameDayOnly: true, limit: 8 },
  to: { sameDayOnly: true, sort: "price-asc", diversify: 2, limit: 8 },
};

/** "Send flowers from abroad" pages: gift occasions, one product per category (widest choice). */
const FROM_ABROAD: [locale: string, slug: string, occasions: string[]][] = [
  ["ar", "irsal-ward-ila-vienna", ["geburtstag", "liebe", "danke", "jahrestag"]],
  ["bks", "slanje-cvijeca-u-bec", ["geburtstag", "danke", "liebe", "einfach-so"]],
  ["ce", "nokhchiychura-vene-zezagash", ["geburtstag", "liebe", "danke", "jahrestag"]],
  ["cs", "kvetiny-z-ceska-do-vidne", ["geburtstag", "danke", "liebe", "einfach-so"]],
  ["da", "send-blomster-fra-danmark-til-wien", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["en", "send-flowers-from-abroad", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["es", "enviar-flores-desde-espana-latinoamerica", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["fa", "ersal-gol-be-vien-az-kharej", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["fi", "kukat-suomesta-wieniin", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["fr", "envoyer-fleurs-vienne", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["it", "inviare-fiori-a-vienna", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["nl", "bloemen-vanuit-nederland-en-belgie", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["no", "send-blomster-fra-norge-til-wien", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["pl", "kwiaty-z-polski-do-wiednia", ["geburtstag", "danke", "liebe", "einfach-so"]],
  ["ro", "flori-din-romania-la-viena", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["ru", "cvety-v-venu-iz-za-rubezha", ["geburtstag", "liebe", "danke", "jahrestag"]],
  ["sk", "kvety-zo-slovenska-do-viedne", ["geburtstag", "danke", "liebe", "einfach-so"]],
  ["sl", "roze-iz-slovenije-na-dunaj", ["geburtstag", "danke", "liebe", "einfach-so"]],
  ["sq", "lule-ne-vjene-nga-shqiperia-kosova", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["sv", "skicka-blommor-fran-sverige", ["geburtstag", "liebe", "danke", "einfach-so"]],
  ["tr", "turkiyeden-viyanaya-cicek-gonder", ["geburtstag", "jahrestag", "liebe"]],
];

export const LANDING_FILTER_UPDATES: LandingFilterUpdate[] = [
  // German weekend page shared the hub's filter: one product per category instead.
  { locale: "de", slug: "blumen-am-wochenende-liefern", from: { limit: 8 }, to: { diversify: 1, limit: 8 } },
  // Christmas: the Christmas and Advent wreaths the text promises come first.
  {
    locale: "de", slug: "blumen-zu-weihnachten",
    from: { occasions: ["liebe", "jahrestag", "danke", "geburtstag", "einfach-so"], colors: ["rot"], seasons: ["winter", "ganzjaehrig"], limit: 8 },
    to: {
      occasions: ["liebe", "jahrestag", "danke", "geburtstag", "einfach-so"], colors: ["rot"], seasons: ["winter", "ganzjaehrig"],
      pin: ["weihnachtskranz-rot", "weihnachtskranz-gold-rot", "adventskraenze"], limit: 8,
    },
  },
  // English hotel page showed the roses page's grid: white and cream, one per category (the
  // text suggests a potted orchid as an alternative – it is part of that choice).
  {
    locale: "en", slug: "flowers-for-hotel-guests-vienna",
    from: { occasions: ["jahrestag", "geburtstag", "liebe", "einfach-so"], limit: 8 },
    to: { occasions: ["jahrestag", "geburtstag", "liebe", "einfach-so"], colors: ["weiss", "creme"], diversify: 1, limit: 8 },
  },
  // Chechen delivery hub and same-day page filter by occasions (all of them) instead of nothing.
  {
    locale: "ce", slug: "venakh-zezagash-dakhachor",
    from: { occasions: ["geburtstag", "liebe", "danke", "jahrestag", "einfach-so"], limit: 8 },
    to: { occasions: ["geburtstag", "liebe", "danke", "jahrestag", "einfach-so"], diversify: 2, limit: 8 },
  },
  {
    locale: "ce", slug: "tsu-diynakh-zezagash-dakhachor",
    from: { occasions: ["geburtstag", "liebe", "danke", "jahrestag", "gute-besserung", "einfach-so"], sameDayOnly: true, limit: 8 },
    to: { occasions: ["geburtstag", "liebe", "danke", "jahrestag", "gute-besserung", "einfach-so"], sameDayOnly: true, sort: "price-asc", diversify: 2, limit: 8 },
  },
  ...FROM_ABROAD.map(([locale, slug, occasions]): LandingFilterUpdate => ({
    locale, slug, from: { occasions, limit: 8 }, to: { occasions, diversify: 1, limit: 8 },
  })),
  // Delivery hubs (unfiltered) of every language: at most two per category.
  { locale: "*", slug: "*", from: { limit: 8 }, to: { diversify: 2, limit: 8 } },
  { locale: "*", slug: "*", ...SAME_DAY },
  // Wedding pages (3 products): white and cream bouquets for weddings and anniversaries – the
  // filter the Ukrainian page already uses; the texts speak of white or red-and-white bouquets.
  { locale: "*", slug: "*", from: { occasions: ["hochzeit"], limit: 8 }, to: { occasions: ["hochzeit", "jahrestag"], colors: ["weiss", "creme"], limit: 8 } },
  // Birth pages (2 products): soft pastel bouquets – the filter of the Arabic, Russian and Chechen pages.
  { locale: "*", slug: "*", from: { occasions: ["geburt"], limit: 8 }, to: { occasions: ["geburt", "einfach-so"], category: "pastell", limit: 8 } },
];

/** JSON with sorted keys – filters compare equal regardless of key order. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().filter((k) => (value as Record<string, unknown>)[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export const sameFilter = (a: unknown, b: unknown) => canonical(a) === canonical(b);

/**
 * Applies the updates for one language to a landing-pages document. The first matching
 * update wins (specific slugs before `*`). Same list when nothing changed.
 */
export function updateLandingFilters<T>(doc: T, locale: string, updates: LandingFilterUpdate[] = LANDING_FILTER_UPDATES): T {
  if (!Array.isArray(doc)) return doc;
  let changed = false;
  const next = doc.map((page) => {
    if (!page || typeof page !== "object") return page;
    const p = page as { slug?: unknown; productFilter?: unknown };
    const u = updates.find((x) => (x.locale === locale || x.locale === "*") && (x.slug === p.slug || x.slug === "*") && sameFilter(x.from, p.productFilter));
    if (!u) return page;
    changed = true;
    return { ...p, productFilter: structuredClone(u.to) };
  });
  return (changed ? next : doc) as T;
}

import type { Category, DeliveryZone, Product, ProductSize, SiteSettings } from "@/types";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { routes } from "@/lib/urls";
import { onSale } from "@/lib/sale";
import { primaryImage } from "@/lib/catalog";
import { merchantShipping } from "@/lib/merchant-shipping";
import { PRODUCT_SIZE_PARAM } from "@/lib/product-variant";

/**
 * Google Merchant Center product feed (RSS 2.0 with the `g:` namespace), built from the live CMS
 * data – prices, sale prices and stock follow the admin without anyone maintaining a feed.
 * Pure: no Next.js, no filesystem (data comes from src/lib/merchant-feed-data.ts).
 * Served at /feeds/google-merchant.xml (German) and /feeds/google-merchant-en.xml (English);
 * setup and the shipping decision: docs/seo/MERCHANT-CENTER.md.
 *
 * Only facts from the data: no GTIN/MPN (hand-tied goods → `identifier_exists=no`), no ratings.
 */

export type FeedLocale = Extract<Locale, "de" | "en">;

export interface MerchantFeedInput {
  products: Product[];
  zones: DeliveryZone[];
  settings: SiteSettings;
  categories: Category[];
  locale: FeedLocale;
  /** Shop-local date (YYYY-MM-DD). */
  today: string;
  ordersPaused: boolean;
  /** Regions whose highest zone fee is advertised as the one Austrian shipping price (`[]` = all active zones). */
  shippingRegions: string[];
}

/** Google product taxonomy ids (verified against taxonomy-with-ids, see docs/seo/STRUCTURED-DATA-MERCHANT.md). */
export const GOOGLE_CATEGORY = {
  freshCutFlowers: 2899,
  pottedHouseplants: 543558,
  wreathsAndGarlands: 6267,
} as const;

export function googleProductCategory(categorySlug: string): number {
  if (categorySlug === "pflanzen") return GOOGLE_CATEGORY.pottedHouseplants;
  if (categorySlug === "advent") return GOOGLE_CATEGORY.wreathsAndGarlands;
  return GOOGLE_CATEGORY.freshCutFlowers;
}

const TEXT = {
  de: { stems: (n: number) => `${n} Stiele`, service: "Lieferung", description: "Produktfeed" },
  en: { stems: (n: number) => `${n} stems`, service: "Delivery", description: "Product feed" },
} satisfies Record<FeedLocale, unknown>;

const MAX = { id: 50, title: 150, description: 5000, additionalImages: 10 } as const;

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Control characters are not allowed in XML 1.0.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

/** Plain text for `g:description`: no HTML tags, no Markdown emphasis/links, collapsed whitespace. */
export function plainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

const money = (n: number) => `${n.toFixed(2)} EUR`;

/** UTC offset of a time zone on a date, e.g. "+01:00" (winter) / "+02:00" (summer) for Vienna. */
export function utcOffset(date: string, timeZone: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(new Date(Date.UTC(y, m - 1, d, 12)))
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const match = /GMT([+-]\d{2}):?(\d{2})?/.exec(part);
  return match ? `${match[1]}:${match[2] ?? "00"}` : "+00:00";
}

/** Products that can be bought online right now at a fixed price (no "auf Anfrage", no "Preis folgt"). */
export function isFeedProduct(p: Product): boolean {
  return p.active && p.deliverable && !p.requestOnly && !p.pricePending && p.sizes.some((s) => s.price > 0);
}

function customLabel(p: Product): string | null {
  if (p.category === "trauer") return "trauer";
  if (p.bestseller) return "bestseller";
  if (p.category === "saisonal" || p.category === "advent") return "saisonal";
  return null;
}

function tag(name: string, value: string | number): string {
  return `<g:${name}>${escapeXml(String(value))}</g:${name}>`;
}

interface FeedContext {
  base: string;
  input: MerchantFeedInput;
  categoryName: Map<string, string>;
  shippingXml: string;
}

function itemXml(p: Product, size: ProductSize, ctx: FeedContext): string {
  const { base, input } = ctx;
  const t = TEXT[input.locale];
  const variants = p.sizes.length > 1;
  const pageUrl = `${base}${localizePath(input.locale, routes.product(p.slug))}`;
  const link = variants ? `${pageUrl}?${PRODUCT_SIZE_PARAM}=${size.id}` : pageUrl;
  const abs = (src: string) => (src.startsWith("http") ? src : `${base}${src}`);
  const image = abs(size.image ?? primaryImage(p)?.src ?? "");
  const additional = [...new Set([
    ...(size.detailImage ? [abs(size.detailImage)] : []),
    ...p.images.map((i) => abs(i.src)),
  ])].filter((src) => src !== image).slice(0, MAX.additionalImages);
  const soldOut = input.ordersPaused || (p.stock !== null && p.stock <= 0) || (size.stock !== undefined && size.stock <= 0);
  const sale = onSale(size, input.today);
  const title = truncate(
    [variants ? `${p.name} – ${size.label}` : p.name, size.stems ? `(${t.stems(size.stems)})` : ""].filter(Boolean).join(" "),
    MAX.title,
  );
  const description = truncate(plainText(p.description || p.shortDescription), MAX.description);
  const label = customLabel(p);
  const category = ctx.categoryName.get(p.category);
  const tz = input.settings.timezone || "Europe/Vienna";

  const fields = [
    tag("id", `${p.id}-${size.id}`.slice(0, MAX.id)),
    ...(variants ? [tag("item_group_id", p.id)] : []),
    tag("title", title),
    tag("description", description),
    tag("link", link),
    tag("image_link", image),
    ...additional.map((src) => tag("additional_image_link", src)),
    tag("availability", soldOut ? "out_of_stock" : "in_stock"),
    tag("price", money(sale ? size.compareAtPrice! : size.price)),
    ...(sale ? [tag("sale_price", money(size.price))] : []),
    ...(sale && size.saleEndsOn
      ? [tag("sale_price_effective_date", `${input.today}T00:00${utcOffset(input.today, tz)}/${size.saleEndsOn}T23:59${utcOffset(size.saleEndsOn, tz)}`)]
      : []),
    tag("brand", input.settings.brand.name),
    tag("condition", "new"),
    tag("identifier_exists", "no"),
    ...(variants ? [tag("size", size.label)] : []),
    tag("google_product_category", googleProductCategory(p.category)),
    ...(category ? [tag("product_type", category)] : []),
    ctx.shippingXml,
    ...(label ? [tag("custom_label_0", label)] : []),
  ].filter(Boolean);
  return `<item>\n    ${fields.join("\n    ")}\n  </item>`;
}

/** The complete feed document. Items: one per size of every product that passes `isFeedProduct`. */
export function buildMerchantFeed(input: MerchantFeedInput): string {
  const base = input.settings.seo.siteUrl.replace(/\/$/, "");
  const t = TEXT[input.locale];
  const shipping = merchantShipping(input.zones, input.shippingRegions);
  const shippingXml = shipping
    ? `<g:shipping>${[
      tag("country", "AT"), tag("service", t.service), tag("price", money(shipping.price)),
      tag("min_handling_time", 0), tag("max_handling_time", shipping.maxHandlingDays),
      tag("min_transit_time", 0), tag("max_transit_time", 0),
    ].join("")}</g:shipping>`
    : "";
  const ctx: FeedContext = {
    base,
    input,
    categoryName: new Map(input.categories.map((c) => [c.slug, c.name])),
    shippingXml,
  };
  const items = input.products
    .filter(isFeedProduct)
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.id.localeCompare(b.id))
    .flatMap((p) => p.sizes.filter((s) => s.price > 0).map((s) => itemXml(p, s, ctx)));
  const brand = escapeXml(input.settings.brand.name);
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">`,
    `<channel>`,
    `  <title>${brand}</title>`,
    `  <link>${escapeXml(`${base}${localizePath(input.locale, "/")}`)}</link>`,
    `  <description>${brand} ${t.description}</description>`,
    ...items.map((i) => `  ${i}`),
    `</channel>`,
    `</rss>`,
    "",
  ].join("\n");
}

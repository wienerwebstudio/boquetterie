import type { DeliveryZone, FAQ, Product, ProductSize, Review, SiteSettings, SizeId } from "@/types";
import { ordersPaused } from "@/lib/orders-paused";
import { sameAsUrls, whatsappSupport } from "@/lib/social";
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { routes } from "@/lib/urls";
import { onSale } from "@/lib/sale";
import { getLocalNow } from "@/lib/delivery";
import { primaryImage } from "@/lib/catalog";
import { productRatingSummary } from "@/lib/review-rating";
import { PRODUCT_SIZE_PARAM } from "@/lib/product-variant";

/** JSON-LD helpers. Only emit data that actually exists in the content. */

/**
 * Absolute URL of a German path (as in `routes`) in the page's language, so structured data
 * points to the same URL as the canonical (`/en/product/x`, not `/produkt/x`).
 */
export function localizedUrl(path: string, settings: SiteSettings, locale: Locale = DEFAULT_LOCALE) {
  if (path.startsWith("http")) return path;
  return `${settings.seo.siteUrl.replace(/\/$/, "")}${localizePath(locale, path)}`;
}

export function jsonLd(data: Record<string, unknown>) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

const SCHEMA = "https://schema.org";

function siteBase(settings: SiteSettings) {
  return settings.seo.siteUrl.replace(/\/$/, "");
}

/** `@id` of the shop entity – offers and the WebSite point to it as seller / publisher. */
export function organizationId(settings: SiteSettings) {
  return `${siteBase(settings)}/#organization`;
}

function absUrl(src: string, settings: SiteSettings) {
  return src.startsWith("http") ? src : `${siteBase(settings)}${src}`;
}

/**
 * The shop entity (home page of every language). `zones` (active delivery zones) give `areaServed`:
 * Vienna as a city, every other active zone only by its name and postal codes (never a whole state –
 * the shop delivers to a few PLZ areas of Lower Austria, not to all of it).
 *
 * Deliberately NO `hasShippingService` and NO shop-wide `hasMerchantReturnPolicy` (open owner
 * decisions, docs/seo/MERCHANT-CENTER.md §3 and §4.3): structured data for Austria only knows
 * "all of AT", which the shop does not serve, and a shop-wide "no returns" would contradict the
 * Widerrufsbelehrung for potted plants and gift items. Returns are marked per offer (`offerLd`).
 */
export function organizationLd(settings: SiteSettings, zones: DeliveryZone[] = [], locales: readonly Locale[] = []) {
  const base = siteBase(settings);
  const hasAddress = !settings.brand.address.street.startsWith("[");
  const filled = (v: string | undefined) => Boolean(v && v.trim() && !/\[[^\]]*\]/.test(v));
  const wa = whatsappSupport(settings);
  // GEO (docs/seo/GEO.md §4): contact, area and shop languages as facts from the settings.
  const contactPoint = [
    ...(filled(settings.brand.phone) || filled(settings.brand.email) ? [{
      "@type": "ContactPoint",
      contactType: "customer service",
      ...(filled(settings.brand.phone) && { telephone: settings.brand.phone }),
      ...(filled(settings.brand.email) && { email: settings.brand.email }),
    }] : []),
    ...(wa ? [{
      "@type": "ContactPoint",
      contactType: "customer service",
      name: "WhatsApp",
      url: wa.href,
      ...(wa.is247 && {
        hoursAvailable: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => `${SCHEMA}/${d}`),
          opens: "00:00",
          closes: "23:59",
        },
      }),
    }] : []),
  ];
  const outside = zones.filter((z) => z.active && z.region !== "Wien" && z.postalCodes.length > 0);
  return {
    "@context": SCHEMA,
    // An online shop without a walk-in store: "Florist" (a LocalBusiness) would imply premises.
    "@type": "OnlineStore",
    "@id": organizationId(settings),
    name: settings.brand.name,
    url: settings.seo.siteUrl,
    logo: `${base}/images/brand/logo-mark.png`,
    image: `${base}/images/hero/hero-wien-tram-og.jpg`,
    ...(filled(settings.seo.defaultDescription) && { description: settings.seo.defaultDescription }),
    ...(filled(settings.brand.claim) && { slogan: settings.brand.claim }),
    areaServed: [{ "@type": "City", name: "Wien" }, ...outside.map((z) => `${z.name}: PLZ ${z.postalCodes.join(", ")}`)],
    ...(locales.length > 0 && { knowsLanguage: locales.map((l) => LOCALE_INFO[l].htmlLang) }),
    ...(contactPoint.length > 0 && { contactPoint }),
    ...(hasAddress && {
      address: {
        "@type": "PostalAddress",
        streetAddress: settings.brand.address.street,
        postalCode: settings.brand.address.zip,
        addressLocality: settings.brand.address.city,
        addressCountry: "AT",
      },
    }),
    ...(!settings.brand.email.startsWith("[") && { email: settings.brand.email }),
    ...(!settings.brand.phone.startsWith("[") && { telephone: settings.brand.phone }),
    ...(sameAsUrls(settings).length > 0 && { sameAs: sameAsUrls(settings) }),
  };
}

/**
 * About / contact page (GEO, docs/seo/GEO.md §4): the page describes the shop entity. `mainEntity`
 * is the full organization (same `@id` as on the home page), so a fetcher that only loads
 * /ueber-uns or /kontakt still gets name, contact, area and languages. Pass the same
 * `organizationLd(...)` result the home page renders.
 */
export function entityPageLd(
  type: "AboutPage" | "ContactPage",
  page: { name: string; path: string },
  settings: SiteSettings,
  locale: Locale,
  organization: Record<string, unknown>,
) {
  const url = localizedUrl(page.path, settings, locale);
  const entity: Record<string, unknown> = { ...organization };
  delete entity["@context"];
  return {
    "@context": SCHEMA,
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name: page.name,
    inLanguage: LOCALE_INFO[locale].htmlLang,
    mainEntity: entity,
  };
}

/**
 * Site name for Google ("Blumora", not the old name): only on the domain root `/` – language
 * folders (`/en`) get no site name of their own. No SearchAction (sitelinks search box is gone).
 */
export function websiteLd(settings: SiteSettings) {
  const host = new URL(settings.seo.siteUrl).hostname.replace(/^www\./, "");
  return {
    "@context": SCHEMA,
    "@type": "WebSite",
    "@id": `${siteBase(settings)}/#website`,
    name: settings.brand.name,
    alternateName: [host],
    url: settings.seo.siteUrl,
    inLanguage: "de-AT",
    publisher: { "@id": organizationId(settings) },
  };
}

export interface ProductLdOptions {
  locale?: Locale;
  /** Shop-local date (YYYY-MM-DD) – decides whether a sale price is still shown. */
  today?: string;
  /** The reviews the page renders for this product (only real, verified ones count). */
  reviews?: Review[];
}

/** Absolute product page URL in the page language; `size` adds the variant parameter the page preselects. */
export function productUrl(product: Pick<Product, "slug">, settings: SiteSettings, locale: Locale = DEFAULT_LOCALE, sizeId?: SizeId) {
  const url = localizedUrl(routes.product(product.slug), settings, locale);
  return sizeId ? `${url}?${PRODUCT_SIZE_PARAM}=${sizeId}` : url;
}

/**
 * Categories whose products are fresh cut flowers, bouquets or fresh-flower arrangements – excluded
 * from withdrawal by AGB § 7 Abs. 2 / Widerrufsbelehrung Abschnitt 1 (§ 18 Abs. 1 Z 4 FAGG). Only
 * their offers carry "no returns". Not listed on purpose: `pflanzen` and gift items (withdrawal "kann
 * bestehen", AGB § 7 Abs. 4 – open owner decision, docs/seo/MERCHANT-CENTER.md §4.3), `advent`
 * (fir-green wreaths with candles, not cut flowers) and `auf-bestellung` (made to order, no cart).
 * A renamed or new category simply gets no return markup – the safe direction.
 */
export const NO_RETURN_CATEGORIES: ReadonlySet<string> = new Set([
  "rosen", "bunt", "pastell", "elegant-weiss", "saisonal", "premium", "blumenboxen", "trauer",
]);

function returnPolicy(product: Product) {
  if (!NO_RETURN_CATEGORIES.has(product.category)) return null;
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "AT",
    returnPolicyCategory: `${SCHEMA}/MerchantReturnNotPermitted`,
  };
}

function availability(product: Product, size: ProductSize) {
  const soldOut = ordersPaused() || (product.stock !== null && product.stock <= 0) || (size.stock !== undefined && size.stock <= 0);
  return soldOut ? `${SCHEMA}/OutOfStock` : `${SCHEMA}/InStock`;
}

function offerLd(product: Product, size: ProductSize, settings: SiteSettings, url: string, today: string) {
  const sale = onSale(size, today);
  const returns = returnPolicy(product);
  return {
    "@type": "Offer",
    price: size.price.toFixed(2),
    priceCurrency: "EUR",
    itemCondition: `${SCHEMA}/NewCondition`,
    availability: availability(product, size),
    url,
    seller: { "@id": organizationId(settings) },
    ...(sale && {
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        priceType: `${SCHEMA}/StrikethroughPrice`,
        price: size.compareAtPrice!.toFixed(2),
        priceCurrency: "EUR",
      },
      ...(size.saleEndsOn && { priceValidUntil: size.saleEndsOn }),
    }),
    ...(returns && { hasMerchantReturnPolicy: returns }),
  };
}

/**
 * Product page markup, eligible for merchant listings (an `Offer` per size, never `AggregateOffer`):
 * - one size → `Product` with one `Offer`;
 * - several sizes → `ProductGroup` (varies by size) with one `Product` per size, each with its own
 *   `sku` and an offer URL `?groesse=<id>` that the page preselects (configurator.tsx);
 * - "auf Anfrage" → `Product` with a `MadeToOrder` offer (no cart, the team sends an offer);
 * - price pending → no offer at all (a zero price would be wrong).
 * Returns: only cut-flower offers say "no returns" (`NO_RETURN_CATEGORIES`). No shipping markup
 * (see `organizationLd`). The page revalidates hourly so sale and stock state stay current.
 */
export function productLd(product: Product, settings: SiteSettings, opts: ProductLdOptions = {}) {
  const locale = opts.locale ?? DEFAULT_LOCALE;
  const today = opts.today ?? getLocalNow(settings.timezone).date;
  const pageUrl = productUrl(product, settings, locale);
  const images = product.images.map((i) => absUrl(i.src, settings));
  const rating = productRatingSummary(opts.reviews ?? []);
  const common = {
    "@context": SCHEMA,
    "@id": `${pageUrl}#product`,
    name: product.name,
    description: product.shortDescription,
    url: pageUrl,
    image: images,
    brand: { "@type": "Brand", name: settings.brand.name },
    ...(rating && { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.value, reviewCount: rating.count, bestRating: 5, worstRating: 1 } }),
  };
  const sizes = product.sizes;

  if (product.pricePending || !sizes.length) return { ...common, "@type": "Product", sku: product.id };

  if (product.requestOnly) {
    return {
      ...common,
      "@type": "Product",
      sku: product.id,
      offers: {
        "@type": "Offer",
        price: (sizes[0]?.price ?? product.basePrice).toFixed(2),
        priceCurrency: "EUR",
        itemCondition: `${SCHEMA}/NewCondition`,
        availability: `${SCHEMA}/MadeToOrder`,
        url: pageUrl,
        seller: { "@id": organizationId(settings) },
      },
    };
  }

  if (sizes.length === 1) {
    const size = sizes[0];
    return { ...common, "@type": "Product", sku: `${product.id}-${size.id}`, offers: offerLd(product, size, settings, pageUrl, today) };
  }

  const primary = primaryImage(product);
  return {
    ...common,
    "@type": "ProductGroup",
    productGroupID: product.id,
    variesBy: [`${SCHEMA}/size`],
    hasVariant: sizes.map((size) => ({
      "@type": "Product",
      name: `${product.name} – ${size.label}`,
      sku: `${product.id}-${size.id}`,
      inProductGroupWithID: product.id,
      size: size.label,
      image: absUrl(size.image ?? primary?.src ?? "", settings),
      offers: offerLd(product, size, settings, productUrl(product, settings, locale, size.id), today),
    })),
  };
}

/** Items carry German paths (as in `routes`); they are localized for `locale`. */
export function breadcrumbLd(items: { name: string; url: string }[], settings: SiteSettings, locale: Locale = DEFAULT_LOCALE) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: localizedUrl(it.url, settings, locale),
    })),
  };
}

export function faqLd(faqs: FAQ[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />;
}

import { afterEach, describe, expect, it, vi } from "vitest";
import type { DeliveryZone, Product, Review, SiteSettings } from "@/types";
import settingsJson from "../../content/settings.json";
import { productBySlug, zoneById } from "./fixtures";
import { breadcrumbLd, entityPageLd, NO_RETURN_CATEGORIES, organizationLd, productLd, websiteLd } from "@/lib/seo";
import { sizeFromSearch } from "@/lib/product-variant";
import { productRatingSummary } from "@/lib/review-rating";

const settings = settingsJson as unknown as SiteSettings;
const amour = productBySlug("amour"); // 3 sizes
const wreath = productBySlug("weihnachtskranz-rot"); // 1 size, compare-at 49.99
const requestOnly = productBySlug("sunshine-safari");

type Offer = Record<string, unknown> & { url: string; price: string; availability: string; priceSpecification?: Record<string, unknown> };
type Variant = { sku: string; size: string; image: string; offers: Offer };
type Ld = Record<string, unknown> & { offers?: Offer; hasVariant?: Variant[]; aggregateRating?: { ratingValue: number; reviewCount: number } };

const review = (over: Partial<Review>): Review => ({
  id: "r", name: "A.", rating: 5, text: "Schön", productSlug: "amour", verified: true, date: "2026-11-30", demo: false, ...over,
});

afterEach(() => vi.unstubAllEnvs());

describe("productLd – merchant listings", () => {
  it("gives a one-size product a Product with one Offer (no AggregateOffer)", () => {
    const ld = productLd({ ...wreath, sizes: [{ ...wreath.sizes[0], compareAtPrice: undefined }] }, settings, { today: "2026-12-05" }) as Ld;
    expect(ld["@type"]).toBe("Product");
    expect(ld.sku).toBe("p-weihnachtskranz-rot-m");
    expect(ld.offers?.["@type"]).toBe("Offer");
    expect(ld.offers?.price).toBe("35.00");
    expect(ld.offers?.priceCurrency).toBe("EUR");
    expect(ld.offers?.itemCondition).toBe("https://schema.org/NewCondition");
    expect(ld.offers?.availability).toBe("https://schema.org/InStock");
    expect(ld.offers?.seller).toEqual({ "@id": "https://blumora.at/#organization" });
    expect(JSON.stringify(ld)).not.toContain("AggregateOffer");
  });

  it("describes sizes as a ProductGroup with one preselectable variant per size", () => {
    const ld = productLd(amour, settings, { today: "2026-12-05" }) as Ld;
    expect(ld["@type"]).toBe("ProductGroup");
    expect(ld.productGroupID).toBe("p-amour");
    expect(ld.variesBy).toEqual(["https://schema.org/size"]);
    expect(ld.url).toBe("https://blumora.at/produkt/amour");
    expect(ld.hasVariant).toHaveLength(amour.sizes.length);
    expect(ld.hasVariant!.map((v) => v.sku)).toEqual(["p-amour-s", "p-amour-m", "p-amour-l"]);
    expect(ld.hasVariant![2].offers.url).toBe("https://blumora.at/produkt/amour?groesse=l");
    expect(ld.hasVariant![2].offers.price).toBe(amour.sizes[2].price.toFixed(2));
    expect(ld.hasVariant![2].size).toBe(amour.sizes[2].label);
    expect(ld.hasVariant![0].image).toMatch(/^https:\/\/blumora\.at\//);
  });

  it("localizes offer and breadcrumb URLs", () => {
    const ld = productLd(amour, settings, { locale: "en", today: "2026-12-05" }) as Ld;
    expect(ld.url).toBe("https://blumora.at/en/product/amour");
    expect(ld.hasVariant![0].offers.url).toBe("https://blumora.at/en/product/amour?groesse=s");
    const crumbs = breadcrumbLd([{ name: "Home", url: "/" }, { name: "Flowers", url: "/blumen" }, { name: "Roses", url: "/blumen/rosen" }], settings, "en");
    expect(crumbs.itemListElement.map((i) => i.item)).toEqual(["https://blumora.at/en", "https://blumora.at/en/flowers", "https://blumora.at/en/flowers/rosen"]);
  });

  it("has no offer while the price is pending and MadeToOrder for request-only bouquets", () => {
    expect((productLd({ ...amour, pricePending: true }, settings) as Ld).offers).toBeUndefined();
    expect((productLd({ ...amour, pricePending: true }, settings) as Ld).hasVariant).toBeUndefined();
    const req = productLd(requestOnly, settings) as Ld;
    expect(req["@type"]).toBe("Product");
    expect(req.offers?.availability).toBe("https://schema.org/MadeToOrder");
    expect(JSON.stringify(req)).not.toContain("PreOrder");
  });

  it("marks sold-out sizes and paused orders as OutOfStock", () => {
    const soldOut: Product = { ...amour, sizes: amour.sizes.map((s) => (s.id === "m" ? { ...s, stock: 0 } : s)) };
    expect((productLd(soldOut, settings) as Ld).hasVariant!.map((v) => v.offers.availability.split("/").pop())).toEqual(["InStock", "OutOfStock", "InStock"]);
    vi.stubEnv("NEXT_PUBLIC_ORDERS_PAUSED", "true");
    expect((productLd(amour, settings) as Ld).hasVariant!.every((v) => v.offers.availability.endsWith("OutOfStock"))).toBe(true);
  });

  it("shows a sale as StrikethroughPrice with the compare-at price until the last sale day", () => {
    const sale: Product = { ...wreath, sizes: [{ ...wreath.sizes[0], price: 35, compareAtPrice: 49.99, saleEndsOn: "2026-12-31" }] };
    const ld = productLd(sale, settings, { today: "2026-12-05" }) as Ld;
    expect(ld.offers?.price).toBe("35.00");
    expect(ld.offers?.priceSpecification).toEqual({
      "@type": "UnitPriceSpecification", priceType: "https://schema.org/StrikethroughPrice", price: "49.99", priceCurrency: "EUR",
    });
    expect(ld.offers?.priceValidUntil).toBe("2026-12-31");
    expect((productLd(sale, settings, { today: "2027-01-01" }) as Ld).offers?.priceSpecification).toBeUndefined();
  });

  it("marks only cut-flower offers as 'no returns' – never potted plants, wreaths of fir or request-only items", () => {
    const noReturns = { "@type": "MerchantReturnPolicy", applicableCountry: "AT", returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" };
    const bouquet = productLd(amour, settings, { today: "2026-12-05" }) as Ld;
    expect(bouquet.hasVariant!.every((v) => JSON.stringify(v.offers.hasMerchantReturnPolicy) === JSON.stringify(noReturns))).toBe(true);
    expect((productLd({ ...wreath, category: "trauer" }, settings, { today: "2026-12-05" }) as Ld).offers?.hasMerchantReturnPolicy).toEqual(noReturns);
    // AGB § 7 Abs. 4: withdrawal "kann bestehen" for potted plants and gift items – open owner decision.
    expect((productLd({ ...wreath, category: "pflanzen" }, settings, { today: "2026-12-05" }) as Ld).offers?.hasMerchantReturnPolicy).toBeUndefined();
    expect((productLd(wreath, settings, { today: "2026-12-05" }) as Ld).offers?.hasMerchantReturnPolicy).toBeUndefined();
    expect(JSON.stringify(productLd(requestOnly, settings))).not.toContain("MerchantReturn");
    expect(NO_RETURN_CATEGORIES.has("pflanzen")).toBe(false);
  });

  it("derives aggregateRating only from real, verified reviews shown on the page", () => {
    const withStatic = { ...amour, rating: { value: 4.9, count: 120 } };
    expect((productLd(withStatic, settings) as Ld).aggregateRating).toBeUndefined();
    expect((productLd(amour, settings, { reviews: [review({ demo: true }), review({ verified: false })] }) as Ld).aggregateRating).toBeUndefined();
    const ld = productLd(amour, settings, { reviews: [review({ rating: 5 }), review({ id: "r2", rating: 4 }), review({ id: "d", rating: 1, demo: true })] }) as Ld;
    expect(ld.aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 2 });
    expect(productRatingSummary([review({ rating: 5 }), review({ rating: 4 }), review({ rating: 4 })])).toEqual({ value: 4.3, count: 3 });
  });
});

describe("organizationLd / websiteLd", () => {
  const zones: DeliveryZone[] = [
    { ...zoneById("wien-zentrum"), fee: 0, windows: zoneById("wien-zentrum").windows.map((w) => ({ ...w, surcharge: 0 })) },
    { ...zoneById("wien-aussen"), fee: 7.9 },
    { ...zoneById("noe-umland"), fee: 20 },
  ];

  it("links the shop entity with @id and logo, without shop-wide shipping or return claims (open owner decisions)", () => {
    const ld = organizationLd(settings, zones) as Record<string, unknown>;
    expect(ld["@type"]).toBe("OnlineStore");
    expect(ld["@id"]).toBe("https://blumora.at/#organization");
    expect(ld.logo).toBe("https://blumora.at/images/brand/logo-mark.png");
    // Not all of Austria is served and potted plants may be withdrawn: no AT-wide shipping, no shop-wide "no returns".
    expect(ld.hasShippingService).toBeUndefined();
    expect(ld.hasMerchantReturnPolicy).toBeUndefined();
    vi.stubEnv("MERCHANT_FEED_SHIPPING_REGIONS", "Wien");
    expect(JSON.stringify(organizationLd(settings, zones))).not.toMatch(/ShippingService|MerchantReturn/);
  });

  it("names description, area, contact points and shop languages from the settings (GEO)", () => {
    const s = { ...settings, whatsappSupport247: true };
    const ld = organizationLd(s, zones, ["de", "en", "no"]) as Record<string, unknown>;
    expect(ld.description).toBe(settings.seo.defaultDescription);
    expect(ld.slogan).toBe(settings.brand.claim);
    // Lower Austria only as the zone's postal codes, never the whole state.
    expect(ld.areaServed).toEqual([
      { "@type": "City", name: "Wien" },
      "Wien Umland (NÖ): PLZ 2000-2100, 2201, 2301, 2320-2345, 2380, 2391, 2401, 2500-2504, 3400-3402",
    ]);
    expect(JSON.stringify(ld.areaServed)).not.toContain("State");
    expect(ld.knowsLanguage).toEqual(["de-AT", "en", "nb"]);
    const cps = ld.contactPoint as Record<string, unknown>[];
    expect(cps[0]).toMatchObject({ contactType: "customer service", telephone: settings.brand.phone, email: settings.brand.email });
    expect(cps[1]).toMatchObject({ name: "WhatsApp", url: settings.brand.social.whatsapp });
    expect(cps[1].hoursAvailable).toBeDefined();
    expect(JSON.stringify(ld)).not.toMatch(/Bloomery/i);
    const plain = organizationLd({ ...settings, whatsappSupport247: false }) as Record<string, unknown>;
    expect(plain.knowsLanguage).toBeUndefined();
    expect((plain.contactPoint as Record<string, unknown>[])[1].hoursAvailable).toBeUndefined();
  });

  it("leaves out placeholders and shipping without zones; never LocalBusiness", () => {
    const placeholder = { ...settings, brand: { ...settings.brand, address: { ...settings.brand.address, street: "[Straße]" }, email: "[E-Mail]", phone: "[Telefon]" } };
    const ld = organizationLd(placeholder) as Record<string, unknown>;
    expect(ld.address).toBeUndefined();
    expect(ld.email).toBeUndefined();
    expect(ld.telephone).toBeUndefined();
    expect(JSON.stringify(ld.contactPoint ?? []), "placeholder").not.toMatch(/\[(E-Mail|Telefon)\]/);
    expect(ld.hasShippingService).toBeUndefined();
    expect(JSON.stringify(ld)).not.toMatch(/LocalBusiness|Florist|aggregateRating/);
  });

  it("about and contact pages carry the same shop entity as the home page (GEO)", () => {
    const org = organizationLd(settings, zones, ["de", "en"]);
    const about = entityPageLd("AboutPage", { name: "Über uns", path: "/ueber-uns" }, settings, "de", org);
    expect(about).toMatchObject({ "@type": "AboutPage", url: "https://blumora.at/ueber-uns", inLanguage: "de-AT", name: "Über uns" });
    const entity = about.mainEntity as Record<string, unknown>;
    expect(entity["@id"]).toBe(org["@id"]);
    expect(entity["@context"]).toBeUndefined();
    expect(entity.contactPoint).toEqual(org.contactPoint);
    expect(org["@context"], "input not mutated").toBe("https://schema.org");
    const contact = entityPageLd("ContactPage", { name: "Contact", path: "/kontakt" }, settings, "en", org);
    expect(contact).toMatchObject({ "@type": "ContactPage", url: "https://blumora.at/en/contact", "@id": "https://blumora.at/en/contact#webpage", inLanguage: "en" });
    expect((contact.mainEntity as Record<string, unknown>)["@id"]).toBe("https://blumora.at/#organization");
    expect(JSON.stringify([about, contact])).not.toMatch(/Bloomery|\[…\]/i);
  });

  it("names the site Blumora (not the old name) and links the publisher", () => {
    const ld = websiteLd(settings);
    expect(ld).toMatchObject({ "@type": "WebSite", name: "Blumora", url: "https://blumora.at", alternateName: ["blumora.at"], publisher: { "@id": "https://blumora.at/#organization" } });
    expect(JSON.stringify(ld)).not.toMatch(/bloomery|SearchAction/i);
  });
});

describe("variant URL ?groesse=", () => {
  it("accepts only sizes of the product", () => {
    expect(sizeFromSearch(amour, "?groesse=l")).toBe("l");
    expect(sizeFromSearch(amour, "?groesse=XL")).toBeNull();
    expect(sizeFromSearch(amour, "?groesse=M&utm_source=x")).toBe("m");
    expect(sizeFromSearch(amour, "")).toBeNull();
    expect(sizeFromSearch(amour, "?groesse=")).toBeNull();
  });
});

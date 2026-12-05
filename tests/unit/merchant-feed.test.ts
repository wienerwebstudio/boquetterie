import { describe, expect, it } from "vitest";
import type { DeliveryZone, Product, SiteSettings } from "@/types";
import settingsJson from "../../content/settings.json";
import { categories, productBySlug, zoneById } from "./fixtures";
import { buildMerchantFeed, escapeXml, googleProductCategory, isFeedProduct, plainText, utcOffset, type MerchantFeedInput } from "@/lib/merchant-feed";
import { merchantShipping, merchantShippingRegions } from "@/lib/merchant-shipping";

const settings = settingsJson as unknown as SiteSettings;

/** The live zone set-up: Vienna 0 / 4.90 / 7.90 €, Lower Austria 20 € (fees are the test's own). */
const zones: DeliveryZone[] = [
  { ...zoneById("wien-zentrum"), id: "w1", fee: 0, windows: zoneById("wien-zentrum").windows.map((w) => ({ ...w, surcharge: 0 })) },
  { ...zoneById("wien-innen"), id: "w2", fee: 4.9 },
  { ...zoneById("wien-aussen"), id: "w3", fee: 7.9 },
  { ...zoneById("noe-umland"), fee: 20 },
  { ...zoneById("wien-aussen"), id: "inactive", fee: 99, active: false },
];

const amour = productBySlug("amour"); // 3 sizes with stems
const wreath = productBySlug("weihnachtskranz-rot"); // 1 size, sale 35.00 instead of 49.99
const requestOnly = productBySlug("sunshine-safari");

function input(over: Partial<MerchantFeedInput> = {}): MerchantFeedInput {
  return {
    products: [amour, wreath, requestOnly],
    zones, settings, categories,
    locale: "de", today: "2026-12-05", ordersPaused: false, shippingRegions: [],
    ...over,
  };
}

const items = (xml: string) => xml.split("<item>").slice(1);
const field = (item: string, name: string) => new RegExp(`<g:${name}>([^<]*)</g:${name}>`).exec(item)?.[1];
const fields = (item: string, name: string) => [...item.matchAll(new RegExp(`<g:${name}>([^<]*)</g:${name}>`, "g"))].map((m) => m[1]);

describe("Merchant feed – selection", () => {
  it("lists only active, deliverable, priced products that can be bought online", () => {
    const inactive: Product = { ...amour, id: "p-off", slug: "off", active: false };
    const pending: Product = { ...amour, id: "p-pending", slug: "pending", pricePending: true };
    const undeliverable: Product = { ...amour, id: "p-undeliverable", slug: "undeliverable", deliverable: false };
    const xml = buildMerchantFeed(input({ products: [amour, inactive, pending, undeliverable, requestOnly, wreath] }));
    const ids = items(xml).map((i) => field(i, "id")).sort();
    expect(ids).toEqual(["p-amour-l", "p-amour-m", "p-amour-s", "p-weihnachtskranz-rot-m"]);
    expect(xml).not.toContain(requestOnly.id);
    expect(isFeedProduct(requestOnly)).toBe(false);
  });

  it("has one item per size with unique, stable ids ≤ 50 and item_group_id only for variants", () => {
    const list = items(buildMerchantFeed(input()));
    const ids = list.map((i) => field(i, "id")!);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.length).toBeLessThanOrEqual(50);
    expect(list.filter((i) => field(i, "id")!.startsWith("p-amour")).every((i) => field(i, "item_group_id") === "p-amour")).toBe(true);
    expect(field(list.find((i) => field(i, "id") === "p-weihnachtskranz-rot-m")!, "item_group_id")).toBeUndefined();
  });
});

describe("Merchant feed – fields", () => {
  it("formats prices and maps sale prices with their end date in Vienna time", () => {
    const list = items(buildMerchantFeed(input()));
    const m = list.find((i) => field(i, "id") === "p-amour-m")!;
    expect(field(m, "price")).toBe("64.90 EUR");
    expect(field(m, "sale_price")).toBeUndefined();

    const onSaleWreath: Product = { ...wreath, sizes: [{ ...wreath.sizes[0], saleEndsOn: "2026-12-31" }] };
    const sale = items(buildMerchantFeed(input({ products: [onSaleWreath] })))[0];
    expect(field(sale, "price")).toBe("49.99 EUR");
    expect(field(sale, "sale_price")).toBe("35.00 EUR");
    expect(field(sale, "sale_price_effective_date")).toBe("2026-12-05T00:00+01:00/2026-12-31T23:59+01:00");

    const expired = items(buildMerchantFeed(input({ products: [onSaleWreath], today: "2027-01-01" })))[0];
    expect(field(expired, "price")).toBe("35.00 EUR");
    expect(field(expired, "sale_price")).toBeUndefined();
  });

  it("marks everything out of stock while orders are paused, and sold-out sizes", () => {
    expect(items(buildMerchantFeed(input({ ordersPaused: true }))).every((i) => field(i, "availability") === "out_of_stock")).toBe(true);
    const soldOutL: Product = { ...amour, sizes: amour.sizes.map((s) => (s.id === "l" ? { ...s, stock: 0 } : s)) };
    const list = items(buildMerchantFeed(input({ products: [soldOutL] })));
    expect(list.map((i) => field(i, "availability"))).toEqual(["in_stock", "in_stock", "out_of_stock"]);
    const productSoldOut = items(buildMerchantFeed(input({ products: [{ ...amour, stock: 0 }] })));
    expect(productSoldOut.every((i) => field(i, "availability") === "out_of_stock")).toBe(true);
  });

  it("states brand, condition and identifier_exists=no – never a GTIN", () => {
    const xml = buildMerchantFeed(input());
    for (const i of items(xml)) {
      expect(field(i, "brand")).toBe("Blumora");
      expect(field(i, "condition")).toBe("new");
      expect(field(i, "identifier_exists")).toBe("no");
    }
    expect(xml).not.toMatch(/<g:(gtin|mpn)>/);
    expect(xml).toContain('xmlns:g="http://base.google.com/ns/1.0"');
  });

  it("uses absolute links with the variant parameter and prefers the size image", () => {
    const withImage: Product = { ...amour, sizes: amour.sizes.map((s) => (s.id === "m" ? { ...s, image: "/images/amour-m.jpg" } : s)) };
    const list = items(buildMerchantFeed(input({ products: [withImage, wreath] })));
    const m = list.find((i) => field(i, "id") === "p-amour-m")!;
    expect(field(m, "link")).toBe("https://blumora.at/produkt/amour?groesse=m");
    expect(field(m, "image_link")).toBe("https://blumora.at/images/amour-m.jpg");
    expect(fields(m, "additional_image_link").length).toBeLessThanOrEqual(10);
    expect(fields(m, "additional_image_link")).not.toContain("https://blumora.at/images/amour-m.jpg");
    const s = list.find((i) => field(i, "id") === "p-amour-s")!;
    expect(field(s, "image_link")).toBe(`https://blumora.at${amour.images.find((i) => i.kind === "front")?.src ?? amour.images[0].src}`);
    const single = list.find((i) => field(i, "id") === "p-weihnachtskranz-rot-m")!;
    expect(field(single, "link")).toBe("https://blumora.at/produkt/weihnachtskranz-rot");
    expect(field(single, "size")).toBeUndefined();
    expect(field(m, "size")).toBe(amour.sizes[1].label);
    expect(field(m, "title")).toBe(`Amour – ${amour.sizes[1].label} (15 Stiele)`);
  });

  it("escapes XML special characters", () => {
    expect(escapeXml(`Rosen & Tulpen <"Liebe">'`)).toBe("Rosen &amp; Tulpen &lt;&quot;Liebe&quot;&gt;&apos;");
    const xml = buildMerchantFeed(input({ products: [{ ...amour, name: "Rosen & Liebe" }] }));
    expect(xml).toContain("<g:title>Rosen &amp; Liebe – ");
    expect(xml).not.toMatch(/Rosen & Liebe/);
    expect(plainText("Ein **schöner** [Strauß](https://x.at) <b>für</b>\n\nDich")).toBe("Ein schöner Strauß für Dich");
  });

  it("builds the English feed with English texts and /en/product links", () => {
    const en: Product = { ...amour, name: "Amour EN" };
    const list = items(buildMerchantFeed(input({ locale: "en", products: [en] })));
    expect(field(list[0], "title")).toMatch(/^Amour EN – .+ \(9 stems\)$/);
    expect(field(list[0], "link")).toBe("https://blumora.at/en/product/amour?groesse=s");
    expect(list[0]).toContain("<g:service>Delivery</g:service>");
  });

  it("maps categories to the Google product taxonomy", () => {
    expect(googleProductCategory("pflanzen")).toBe(543558);
    expect(googleProductCategory("advent")).toBe(6267);
    expect(googleProductCategory("rosen")).toBe(2899);
    expect(googleProductCategory("trauer")).toBe(2899);
    const list = items(buildMerchantFeed(input()));
    expect(field(list.find((i) => field(i, "id") === "p-weihnachtskranz-rot-m")!, "google_product_category")).toBe("6267");
    expect(field(list[0], "product_type")).toBe("Rosen");
  });
});

describe("Merchant shipping – one price for Austria", () => {
  it("advertises the highest fee of ALL active zones by default (never too low for Lower Austria)", () => {
    expect(merchantShipping(zones, [])).toEqual({ price: 20, maxHandlingDays: 1 });
    const item = items(buildMerchantFeed(input()))[0];
    expect(item).toContain("<g:shipping><g:country>AT</g:country><g:service>Lieferung</g:service><g:price>20.00 EUR</g:price>");
    expect(items(buildMerchantFeed(input({ shippingRegions: ["Wien", "Niederösterreich"] })))[0]).toContain("<g:price>20.00 EUR</g:price><g:min_handling_time>");
  });

  it("narrows to the Vienna zones only when the owners choose it explicitly (Option A)", () => {
    expect(merchantShipping(zones, ["Wien"])).toEqual({ price: 7.9, maxHandlingDays: 1 });
    expect(items(buildMerchantFeed(input({ shippingRegions: ["Wien"] })))[0]).toContain("<g:price>7.90 EUR</g:price>");
  });

  it("ignores inactive zones and never understates on an unknown region", () => {
    expect(merchantShipping(zones, ["Wien"])?.price).not.toBe(99);
    expect(merchantShipping(zones, ["Tirol"])?.price).toBe(20);
    expect(merchantShipping(zones.map((z) => ({ ...z, active: false })), ["Wien"])).toBeNull();
  });

  it("reads the regions from the env value, default all active zones", () => {
    expect(merchantShippingRegions(undefined)).toEqual([]);
    expect(merchantShippingRegions("")).toEqual([]);
    expect(merchantShippingRegions("Wien")).toEqual(["Wien"]);
    expect(merchantShippingRegions(" Wien , Niederösterreich ")).toEqual(["Wien", "Niederösterreich"]);
  });

  it("knows Vienna's summer and winter offset", () => {
    expect(utcOffset("2026-12-05", "Europe/Vienna")).toBe("+01:00");
    expect(utcOffset("2026-07-05", "Europe/Vienna")).toBe("+02:00");
  });
});

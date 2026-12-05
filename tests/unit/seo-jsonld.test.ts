import { describe, expect, it } from "vitest";
import type { SiteSettings } from "@/types";
import settingsJson from "../../content/settings.json";
import { products } from "./fixtures";
import { breadcrumbLd, localizedUrl, productLd } from "@/lib/seo";

const settings = settingsJson as unknown as SiteSettings;
const product = products.find((p) => !p.pricePending) ?? products[0];

describe("JSON-LD URLs follow the page language", () => {
  it("points Product offers to the canonical URL of the language", () => {
    const single = { ...product, pricePending: false, sizes: product.sizes.slice(0, 1) };
    const de = productLd(single, settings) as { offers?: { url: string } };
    expect(de.offers?.url).toBe(`https://blumora.at/produkt/${product.slug}`);
    const en = productLd(single, settings, { locale: "en" }) as { offers?: { url: string } };
    expect(en.offers?.url).toBe(`https://blumora.at/en/product/${product.slug}`);
  });

  it("localizes breadcrumb items and keeps absolute URLs as they are", () => {
    const items = [{ name: "Blumen", url: "/blumen" }, { name: "Rosen", url: "/blumen/rosen" }];
    const tr = breadcrumbLd(items, settings, "tr").itemListElement.map((i) => i.item);
    expect(tr).toEqual(["https://blumora.at/tr/cicekler", "https://blumora.at/tr/cicekler/rosen"]);
    const de = breadcrumbLd(items, settings).itemListElement.map((i) => i.item);
    expect(de).toEqual(["https://blumora.at/blumen", "https://blumora.at/blumen/rosen"]);
    expect(breadcrumbLd([{ name: "Home", url: "/" }], settings, "en").itemListElement[0].item).toBe("https://blumora.at/en");
    expect(localizedUrl("https://example.org/x", settings, "en")).toBe("https://example.org/x");
  });

  it("gives topic pages of other languages their own URL (no German 404 URL)", () => {
    expect(breadcrumbLd([{ name: "Send flowers", url: "/send-flowers-vienna" }], settings, "en").itemListElement[0].item)
      .toBe("https://blumora.at/en/send-flowers-vienna");
  });
});

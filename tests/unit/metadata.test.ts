import { beforeEach, describe, expect, it, vi } from "vitest";
import settingsJson from "../../content/settings.json";
import type { Locale } from "@/i18n/config";

let locale: Locale = "de";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/cms", () => ({ getSettings: async () => settingsJson }));
vi.mock("@/i18n/server", () => ({ currentLocale: async () => locale }));

import { languageAlternates, pageMetadata, withoutTrailingBrand } from "@/lib/metadata";
import { hasFilterParams } from "@/lib/shop-filters";
import { LIVE_LOCALES } from "@/i18n/config";

describe("hreflang alternates", () => {
  it("lists every live language (BKS as bs/hr/sr) plus x-default on the German URL", () => {
    const alt = languageAlternates("/blumen/rosen");
    expect(Object.keys(alt)).toHaveLength(LIVE_LOCALES.length + 2 + 1);
    expect(alt.de).toBe("/blumen/rosen");
    expect(alt["x-default"]).toBe("/blumen/rosen");
    expect(alt.en).toBe("/en/flowers/rosen");
    expect(alt.tr).toBe("/tr/cicekler/rosen");
    expect([alt.bs, alt.hr, alt.sr]).toEqual(["/bks/cvijece/rosen", "/bks/cvijece/rosen", "/bks/cvijece/rosen"]);
  });

  it("has no x-default when German is not among the languages", () => {
    expect(languageAlternates("/send-flowers-vienna", ["en"])).toEqual({ en: "/en/send-flowers-vienna" });
  });
});

describe("pageMetadata", () => {
  beforeEach(() => { locale = "de"; });

  it("sets a self-referencing canonical and hreflang for indexable pages", async () => {
    const meta = await pageMetadata({ title: "Rosen", path: "/blumen/rosen" });
    expect(meta.alternates?.canonical).toBe("/blumen/rosen");
    expect(Object.keys(meta.alternates?.languages ?? {}).length).toBeGreaterThan(20);
    expect(meta.robots).toBeUndefined();
    locale = "en";
    const en = await pageMetadata({ title: "Roses", path: "/blumen/rosen" });
    expect(en.alternates?.canonical).toBe("/en/flowers/rosen");
    expect(en.openGraph?.url).toBe("/en/flowers/rosen");
  });

  it("noindex keeps the page followed, drops hreflang and keeps the canonical", async () => {
    const meta = await pageMetadata({ title: "Rosen", path: "/blumen/rosen", noindex: true });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.languages).toBeUndefined();
    expect(meta.alternates?.canonical).toBe("/blumen/rosen");
  });

  it("single-language pages (topic pages) get no hreflang", async () => {
    locale = "en";
    const meta = await pageMetadata({ title: "Send flowers", path: "/send-flowers-vienna", locales: ["en"] });
    expect(meta.alternates?.canonical).toBe("/en/send-flowers-vienna");
    expect(meta.alternates?.languages).toBeUndefined();
  });
});

describe("brand in the title", () => {
  it("removes a trailing brand the layout template would repeat", () => {
    expect(withoutTrailingBrand("Consegna fiori a Vienna – bouquet a domicilio | Blumora", "Blumora")).toBe("Consegna fiori a Vienna – bouquet a domicilio");
    expect(withoutTrailingBrand("Lule në Vjenë nga Shqipëria & Kosova – Blumora", "Blumora")).toBe("Lule në Vjenë nga Shqipëria & Kosova");
    expect(withoutTrailingBrand("Lähetä kukkia Suomesta Wieniin | Blumora | Blumora ", "Blumora")).toBe("Lähetä kukkia Suomesta Wieniin");
    expect(withoutTrailingBrand("Poslat květiny z Česka do Vídně - Blumora", "Blumora")).toBe("Poslat květiny z Česka do Vídně");
  });

  it("keeps the brand anywhere else and never empties a title", () => {
    expect(withoutTrailingBrand("Contact – Blumora Vienna, Austria", "Blumora")).toBe("Contact – Blumora Vienna, Austria");
    expect(withoutTrailingBrand("Über Blumora", "Blumora")).toBe("Über Blumora");
    expect(withoutTrailingBrand("Blumora", "Blumora")).toBe("Blumora");
    expect(withoutTrailingBrand("Rosen | Blumora", "")).toBe("Rosen | Blumora");
  });

  it("pageMetadata strips it from title and Open Graph title, not from absolute titles", async () => {
    locale = "it";
    const meta = await pageMetadata({ title: "Fiorista Vienna – bouquet a mano | Blumora", path: "/fiorista-vienna", locales: ["it"] });
    expect(meta.title).toBe("Fiorista Vienna – bouquet a mano");
    expect(meta.openGraph?.title).toBe("Fiorista Vienna – bouquet a mano");
    const home = await pageMetadata({ title: "Consegna fiori a Vienna | Blumora", path: "/", absoluteTitle: true });
    expect(home.title).toEqual({ absolute: "Consegna fiori a Vienna | Blumora" });
    locale = "de";
  });
});

describe("explicit hreflang (topic pages)", () => {
  const languages = { de: "/blumenversand-wien", en: "/en/send-flowers-vienna", "x-default": "/blumenversand-wien" };

  it("uses the given map instead of the one built from the path", async () => {
    locale = "en";
    const meta = await pageMetadata({ title: "Send flowers", path: "/send-flowers-vienna", locales: ["en"], languages });
    expect(meta.alternates?.canonical).toBe("/en/send-flowers-vienna");
    expect(meta.alternates?.languages).toEqual(languages);
    locale = "de";
  });

  it("drops it when the page is noindex", async () => {
    const meta = await pageMetadata({ title: "Blumenversand", path: "/blumenversand-wien", locales: ["de"], languages, noindex: true });
    expect(meta.alternates?.languages).toBeUndefined();
  });
});

describe("listing variants and the index", () => {
  it("filter and sort parameters make a variant noindex", () => {
    expect(hasFilterParams({ anlass: "liebe" })).toBe(true);
    expect(hasFilterParams({ sort: "price-asc" })).toBe(true);
    expect(hasFilterParams({ plz: "1010" })).toBe(true);
    expect(hasFilterParams({ farbe: ["rot"] })).toBe(true);
    expect(hasFilterParams({ sameday: "1", utm_source: "x" })).toBe(true);
  });

  it("tracking and unknown parameters do not", () => {
    expect(hasFilterParams({})).toBe(false);
    expect(hasFilterParams({ utm_source: "chatgpt.com", utm_medium: "referral" })).toBe(false);
    expect(hasFilterParams({ gclid: "x" })).toBe(false);
    expect(hasFilterParams({ fbclid: "x" })).toBe(false);
    expect(hasFilterParams({ srsltid: "x" })).toBe(false);
    expect(hasFilterParams({ anlass: "" })).toBe(false);
  });
});

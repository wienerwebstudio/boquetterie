import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CmsPage, DeliveryZone, Extra, FAQ, LandingPage, Occasion, Review, SiteSettings } from "@/types";
import { buildLlmsFull, buildLlmsTxt, type LlmsData } from "@/lib/llms";
import { categories, products, zones } from "./fixtures";
import settingsJson from "../../content/settings.json";
import occasionsJson from "../../content/occasions.json";
import faqsJson from "../../content/faqs.json";
import extrasJson from "../../content/extras.json";
import landingJson from "../../content/landing-pages.json";
import landingEnJson from "../../content/landing-pages-en.json";
import { LIVE_LOCALES } from "@/i18n/config";
import pagesJson from "../../content/pages.json";

const settings = { ...(settingsJson as unknown as SiteSettings) };
const review = (over: Partial<Review>): Review => ({ id: "r", name: "Anna M.", rating: 5, text: "Wunderschön.", verified: true, demo: false, date: "2026-11-16", ...over });

function data(over: Partial<LlmsData> = {}): LlmsData {
  return {
    settings, products, categories, zones: zones as DeliveryZone[],
    occasions: occasionsJson as Occasion[], faqs: faqsJson as FAQ[], extras: extrasJson as Extra[],
    landingPages: landingJson as LandingPage[], pages: pagesJson as CmsPage[],
    reviews: [review({}), review({ id: "d", name: "Demo", demo: true }), review({ id: "u", name: "Unverified", verified: false })],
    ...over,
  };
}

describe("llms.txt", () => {
  it("has the llmstxt.org shape and links the full file", () => {
    const txt = buildLlmsTxt(data());
    expect(txt.startsWith(`# ${settings.brand.name}\n\n> `)).toBe(true);
    expect(txt).toContain("/llms-full.txt");
    expect(txt).toMatch(/Same-Day/);
  });

  it("links the press page only when it exists (OP-08)", () => {
    expect(buildLlmsTxt(data())).toContain("- [Presse & Fakten](https://blumora.at/presse): ");
    const withoutPress = buildLlmsTxt(data({ pages: (pagesJson as CmsPage[]).filter((p) => p.slug !== "presse") }));
    expect(withoutPress).not.toContain("/presse");
  });
});

describe("llms.txt languages", () => {
  it("lists the home page of every shop language and the English entry points", () => {
    const txt = buildLlmsTxt(data({ locales: LIVE_LOCALES, landingPagesEn: landingEnJson as LandingPage[] }));
    expect(txt).toContain("## Sprachen");
    expect(txt).toContain(`in ${LIVE_LOCALES.length} Sprachen verfügbar`);
    expect(txt).toContain("- [English](https://blumora.at/en)");
    expect(txt).toContain("- [Türkçe](https://blumora.at/tr)");
    expect(txt).toContain("- [Bosanski · Hrvatski · Srpski](https://blumora.at/bks)");
    expect(txt).toContain("(https://blumora.at/en/flowers)");
    expect(txt).toContain("(https://blumora.at/en/delivery)");
    expect(txt).toContain("(https://blumora.at/en/same-day-flower-delivery-vienna)");
    expect(txt).toContain("(https://blumora.at/en/send-flowers-from-abroad)");
    expect(txt).not.toContain("(https://blumora.at/de)");
  });

  it("has no language section for a German-only shop", () => {
    expect(buildLlmsTxt(data())).not.toContain("## Sprachen");
    expect(buildLlmsTxt(data({ locales: ["de"] }))).not.toContain("## Sprachen");
  });
});

describe("llms-full.txt", () => {
  const full = buildLlmsFull(data());

  it("lists every active product with its URL and prices", () => {
    for (const p of products.filter((x) => x.active)) {
      expect(full).toContain(`### ${p.name}`);
      expect(full).toContain(`/produkt/${p.slug}`);
    }
    expect(full).not.toMatch(/inkl\. USt|inklusive Umsatzsteuer/);
  });

  it("lists postal codes, FAQ and only verified, real reviews", () => {
    expect(full).toContain("Postleitzahlen: ");
    expect(full).toContain(`### ${(faqsJson as FAQ[])[0].question.trim()}`);
    expect(full).toContain("Anna M.");
    expect(full).not.toContain("Demo,");
    expect(full).not.toContain("Unverified");
  });

  it("never leaks placeholders, partner or budget data", () => {
    expect(full).not.toMatch(/\[[^\]]*\](?!\()/);
    expect(full).not.toMatch(/Budget|Einkauf|Dody/i);
    const withPlaceholder = buildLlmsFull(data({ settings: { ...settings, brand: { ...settings.brand, phone: "[Telefon]" } } }));
    expect(withPlaceholder).not.toContain("[Telefon]");
  });
});

describe("llms.txt GEO facts (2026-12-05)", () => {
  const realZones = JSON.parse(readFileSync(new URL("../../content/delivery-zones.json", import.meta.url), "utf8")) as DeliveryZone[];

  it("names the data date, all 23 districts, express with its condition and upcoming blackout dates only", () => {
    const txt = buildLlmsTxt(data({ zones: realZones, today: "2026-12-26", settings: { ...settings, blackoutDates: ["2026-12-25", "2026-12-26", "2027-01-01"] } }));
    expect(txt).toContain("Datenstand: 2026-12-26.");
    expect(txt).toContain("- Liefergebiet: alle 23 Wiener Bezirke (PLZ 1010–1230), außerdem Wien Umland (NÖ).");
    const express = (faqsJson as FAQ[]).find((f) => f.id === "f-express")!;
    expect(txt).toContain(`- Express: ${express.answer.trim().replace(/^Ja – /, "")}`);
    expect(txt).toMatch(/- Express: Express-Lieferung in 1–2 Stunden.*Zeitfenster frei ist\./);
    expect(txt).toContain("- Keine Lieferung am: Samstag, 26. Dezember 2026; Freitag, 1. Jänner 2027.");
    expect(txt).not.toContain("25. Dezember 2026");
    expect(buildLlmsTxt(data({ today: "2027-02-01" }))).not.toContain("Keine Lieferung am");
    expect(buildLlmsTxt(data())).not.toContain("Datenstand");
  });

  it("names exactly the payment methods the checkout offers and fills the FAQ token", () => {
    const d = data({ paymentMethods: ["Apple Pay", "Kreditkarte", "PayPal"] });
    expect(buildLlmsTxt(d)).toContain("- Bezahlung: Apple Pay, Kreditkarte, PayPal.");
    const full = buildLlmsFull(d);
    expect(full).toContain("## Bezahlung\n\n- Apple Pay\n- Kreditkarte\n- PayPal\n");
    expect(full).not.toContain("Google Pay");
    expect(full).toContain("Bezahlen kannst du mit Apple Pay, Kreditkarte und PayPal.");
    expect(full).not.toContain("{zahlungsarten}");
    const none = buildLlmsFull(data({ paymentMethods: [] }));
    expect(none).not.toContain("- Bezahlung:");
    expect(none).not.toContain("{zahlungsarten}");
  });

  it("adds the English FAQ and marks request-only bouquets", () => {
    const faqsEn: FAQ[] = [{ id: "f-where", question: "Where do you deliver?", answer: "To all 23 districts of Vienna.", sortOrder: 1 }, { id: "x", question: "[Placeholder]", answer: "x", sortOrder: 2 }];
    const full = buildLlmsFull(data({ faqsEn }));
    expect(full).toContain("## Frequently asked questions (English)");
    expect(full).toContain("### Where do you deliver?\n\nTo all 23 districts of Vienna.");
    expect(full).not.toContain("[Placeholder]");
    const requestOnly = products.find((p) => p.requestOnly && p.active)!;
    const block = full.slice(full.indexOf(`### ${requestOnly.name}`));
    expect(block.slice(0, block.indexOf("\n### ", 4))).toContain("- Bestellung: nur auf Anfrage (https://blumora.at/anfrage)");
    expect(buildLlmsFull(data())).not.toContain("(English)");
  });
});

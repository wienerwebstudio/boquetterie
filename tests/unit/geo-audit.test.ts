import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DeliveryZone, Extra, FAQ, LandingPage, Product, Review, SiteSettings } from "@/types";
import { runGeoAudit, type GeoAuditInput, type GeoLocaleContent } from "@/lib/geo/audit";
import { extractAmounts, extractGermanWeekdays, extractPaymentBrands, extractTimes } from "@/lib/geo/facts";
import { buildLlmsFull, buildLlmsTxt, type LlmsData } from "@/lib/llms";
import { localizeFaq, localizeSettings, type ContentTranslations } from "@/lib/i18n-content";
import { resolveFaqTokens } from "@/lib/faq-tokens";
import { LIVE_LOCALES, type Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { OLD_PHONE } from "@/lib/content-updates-vienna-express";
import { categories, occasions } from "./fixtures";

const read = <T,>(name: string): T => JSON.parse(readFileSync(new URL(`../../content/${name}.json`, import.meta.url), "utf8")) as T;
const settings = read<SiteSettings>("settings");
const zones = read<DeliveryZone[]>("delivery-zones");
const products = read<Product[]>("products");
const extras = read<Extra[]>("extras");
const faqsDe = read<FAQ[]>("faqs");
const reviews = read<Review[]>("reviews");
const landing = (l: Locale) => { try { return read<LandingPage[]>(l === "de" ? "landing-pages" : `landing-pages-${l}`); } catch { return []; } };

/** Live state per docs/seo/GEO.md: Google Pay off, PayPal on. */
const LIVE_PAYMENTS = settings.payments.map((p) => ({ ...p, enabled: p.id === "google_pay" ? false : p.id === "paypal" ? true : p.enabled }));

function input(over: Partial<GeoAuditInput> = {}, s: SiteSettings = settings): GeoAuditInput {
  const available = s.payments.filter((p) => p.enabled).map((p) => ({ id: p.id, label: p.label }));
  const labels = available.map((p) => p.label);
  const locales: GeoLocaleContent[] = LIVE_LOCALES.map((l) => {
    const t = l === "de" ? undefined : read<ContentTranslations>(`i18n-${l}`);
    const ls = localizeSettings(s, t);
    const faqs = resolveFaqTokens(faqsDe.map((f) => localizeFaq(f, t)), ls.payments.filter((p) => p.enabled).map((p) => p.label), l);
    return { locale: l, settings: ls, faqs, landingPages: landing(l) };
  });
  const llms: LlmsData = {
    settings: s, products, categories, occasions, extras, zones, faqs: faqsDe, reviews, landingPages: landing("de"), pages: read("pages"),
    locales: LIVE_LOCALES, landingPagesEn: landing("en"), today: "2026-12-05", paymentMethods: labels,
  };
  const documents: Record<string, unknown> = { settings: s, faqs: faqsDe, pages: read("pages"), homepage: read("homepage"), products };
  for (const l of LIVE_LOCALES) {
    documents[l === "de" ? "landing-pages" : `landing-pages-${l}`] = landing(l);
    if (l !== "de") documents[`i18n-${l}`] = read(`i18n-${l}`);
  }
  return {
    today: "2026-12-05", settings: s, zones, availablePayments: available,
    robots: { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/checkout", "/konto", "/warenkorb", "/en/cart"] }], sitemap: "https://blumora.at/sitemap.xml" },
    robotsProbePaths: ["/", "/llms.txt", "/llms-full.txt", "/sitemap.xml", "/lieferung", "/faq", `/produkt/${products[0].slug}`, localizePath("en", "/"), localizePath("en", "/lieferung")],
    llmsTxt: buildLlmsTxt(llms), llmsFull: buildLlmsFull(llms), locales,
    knownAmounts: [...products.flatMap((p) => p.sizes.map((x) => x.price)), ...extras.map((e) => e.price)],
    reviews, documents, oldPhone: OLD_PHONE,
    ...over,
  };
}

const ids = (r: ReturnType<typeof runGeoAudit>, level?: string) => r.findings.filter((f) => !level || f.level === level).map((f) => f.id);
const live = { ...settings, payments: LIVE_PAYMENTS };

describe("GEO facts extraction", () => {
  it("reads clock times in every notation and ignores amounts and dates", () => {
    expect(extractTimes("bis 18:30 Uhr, sonntags 17:45")).toEqual(["18:30", "17:45"]);
    expect(extractTimes("order by 6:30 pm (5:45 p.m. on Sundays)")).toEqual(["18:30", "17:45"]);
    expect(extractTimes("jusqu’à 18 h 30, le dimanche 17h45")).toEqual(["18:30", "17:45"]);
    expect(extractTimes("senast kl. 18.30")).toEqual(["18:30"]);
    expect(extractTimes("حتى الساعة ١٨:٣٠")).toEqual(["18:30"]);
    expect(extractTimes("تا ساعت ۱۸:۳۰")).toEqual(["18:30"]);
    expect(extractTimes("4,90 € oder 7.90 € am 24.12.2026, in 1–2 Stunden")).toEqual([]);
  });

  it("reads euro amounts, payment brands and German weekdays", () => {
    expect(extractAmounts("gratis oder 4,90 € bzw. €7.90, ab 39,00 EUR")).toEqual([490, 790, 3900]);
    expect(extractAmounts("um 18:30 Uhr")).toEqual([]);
    expect(extractPaymentBrands("Apple Pay, Google Pay, Klarna oder eps")).toEqual(["apple_pay", "google_pay", "klarna", "eps"]);
    expect(extractPaymentBrands("steps and epsilon")).toEqual([]);
    expect(extractGermanWeekdays("Lieferung im Wiener Umland dienstags, donnerstags und samstags.")).toEqual([2, 4, 6]);
    expect(extractGermanWeekdays("Montag bis Samstag bis 18:30 Uhr")).toEqual([1, 2, 3, 4, 5, 6]);
    expect(extractGermanWeekdays("Frisch gebunden")).toBeNull();
  });
});

describe("GEO report on the repository content", () => {
  it("finds no crawler, llms.txt or delivery-day problems", () => {
    const r = runGeoAudit(input({}, live));
    expect(ids(r, "error").filter((id) => /^(R|L|F-4|F-5)/.test(id))).toEqual([]);
    expect(r.matrix).toHaveLength(LIVE_LOCALES.length);
    const gaps = r.matrix.flatMap((row) => Object.entries(row.cells).filter(([, c]) => c === "missing" || c === "untranslated").map(([id]) => `${row.locale}:${id}`));
    expect(gaps).toEqual(["ce:f-abroad"]); // no Chechen translation yet – shown as a K-1 warning
  });

  it("flags the topic pages that still name Google Pay when it is switched off (live state)", () => {
    const r = runGeoAudit(input({}, live));
    const f3 = r.findings.filter((f) => f.id === "F-3");
    expect(f3.length).toBeGreaterThan(0);
    expect(f3.every((f) => f.found === "Google Pay")).toBe(true);
    expect(f3.some((f) => f.locale === "en" && f.source.includes("send-flowers-from-abroad"))).toBe(true);
    // With Google Pay available nothing is wrong.
    expect(ids(runGeoAudit(input()))).not.toContain("F-3");
  });

  it("flags the LinkedIn person profile", () => {
    expect(runGeoAudit(input()).findings.find((f) => f.id === "B-2")?.found).toContain("/in/");
  });
});

describe("GEO report – synthetic failures", () => {
  it("R-1/R-2: a blocked AI crawler and a missing sitemap", () => {
    const r = runGeoAudit(input({ robots: { rules: [{ userAgent: "*", allow: "/" }, { userAgent: "OAI-SearchBot", disallow: "/" }] } }));
    const r1 = r.findings.find((f) => f.id === "R-1")!;
    expect(r1.level).toBe("error");
    expect(r1.found).toContain("OAI-SearchBot /llms.txt");
    expect(r1.found).not.toContain("PerplexityBot");
    expect(ids(r)).toContain("R-2");
  });

  it("F-4: Umland note names other weekdays than the zone delivers on", () => {
    const z = zones.map((x) => (x.id === "noe-umland" ? { ...x, deliveryDays: [1, 2, 3, 4, 5, 6] } : x));
    const f = runGeoAudit(input({ zones: z })).findings.find((x) => x.id === "F-4")!;
    expect(f).toMatchObject({ level: "error", found: "Di, Do, Sa", expected: "Mo, Di, Mi, Do, Fr, Sa" });
  });

  it("F-1: an FAQ with a wrong cutoff time marks the language as contradictory", () => {
    const base = input();
    const de = base.locales[0];
    const faqs = de.faqs.map((f) => (f.id === "f-today" ? { ...f, answer: "Bestell bis 18:00 Uhr." } : f));
    const r = runGeoAudit({ ...base, locales: [{ ...de, faqs }, ...base.locales.slice(1)] });
    expect(r.findings.find((f) => f.id === "F-1" && f.locale === "de")?.found).toBe("18:00");
    expect(r.matrix[0].cells["f-today"]).toBe("conflict");
  });

  it("F-2/F-5: unknown fee and a same-day promise while same-day is off", () => {
    const base = input();
    const de = base.locales[0];
    const faqs = de.faqs.map((f) => (f.id === "f-where" ? { ...f, answer: "Lieferung um 5,90 €." } : f));
    const r = runGeoAudit({ ...base, settings: { ...settings, sameDayEnabled: false }, locales: [{ ...de, faqs }] });
    expect(r.findings.find((f) => f.id === "F-2")?.found).toBe("5,90 €");
    expect(ids(r, "error")).toContain("F-5");
  });

  it("K-1: a missing and an untranslated buying question", () => {
    const base = input();
    const en = base.locales.find((l) => l.locale === "en")!;
    const deWhere = base.locales[0].faqs.find((f) => f.id === "f-where")!;
    const faqs = en.faqs.filter((f) => f.id !== "f-express").map((f) => (f.id === "f-where" ? { ...f, answer: deWhere.answer } : f));
    const r = runGeoAudit({ ...base, locales: [base.locales[0], { ...en, faqs }] });
    expect(r.matrix[1].cells).toMatchObject({ "f-express": "missing", "f-where": "untranslated" });
    expect(r.findings.find((f) => f.id === "K-1" && f.locale === "en")?.level).toBe("warning");
  });

  it("B-1: the old name or phone number in any content document", () => {
    const r = runGeoAudit(input({ documents: { "landing-pages": [{ slug: "x", intro: "Früher Bloomery." }], faqs: [{ answer: `Ruf an: ${OLD_PHONE}` }] } }));
    expect(r.findings.filter((f) => f.id === "B-1")).toHaveLength(2);
    expect(ids(runGeoAudit(input({ documents: { faqs: faqsDe } })))).not.toContain("B-1");
  });

  it("L-1/L-3: llms.txt without fees or with an unfilled token", () => {
    const r = runGeoAudit(input({ llmsTxt: "# Blumora\n- Bezahlung: Google Pay.\n{zahlungsarten}", llmsFull: "Bloomery [Telefon]" }));
    const l1 = r.findings.filter((f) => f.id === "L-1");
    expect(l1[0].found).toContain("Gebühr 4,90 €");
    expect(l1[0].found).toContain("Link auf /llms-full.txt");
    expect(ids(r).filter((id) => id === "L-3").length).toBeGreaterThanOrEqual(3);
    const off = runGeoAudit(input({ llmsTxt: buildLlmsTxt({ ...({} as LlmsData) , ...llmsDataFor(live), paymentMethods: ["Apple Pay", "Google Pay"] }) }, live));
    expect(off.findings.some((f) => f.id === "L-1" && f.found === "Google Pay")).toBe(true);
  });

  it("T-1/T-2/T-3: past years, no upcoming blackout dates in December, old reviews", () => {
    const base = input({ today: "2027-12-10", reviews: [{ id: "r", name: "A", rating: 5, text: "x", verified: true, demo: false, date: "2027-01-01" }] });
    const pages = [{ ...landing("de")[0], intro: "Valentinstag 2026 in Wien" }];
    const r = runGeoAudit({ ...base, locales: [{ ...base.locales[0], landingPages: pages }] });
    expect(r.findings.find((f) => f.id === "T-1")?.found).toContain("2026");
    expect(ids(r, "info")).toEqual(expect.arrayContaining(["T-2", "T-3"]));
  });

  it("never produces scores – only findings, a matrix and counts", () => {
    const r = runGeoAudit(input());
    expect(Object.keys(r).sort()).toEqual(["aiChannels", "counts", "findings", "matrix"]);
  });
});

function llmsDataFor(s: SiteSettings): LlmsData {
  return {
    settings: s, products, categories, occasions, extras, zones, faqs: faqsDe, reviews, landingPages: landing("de"), pages: read("pages"),
  };
}

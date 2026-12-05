import "server-only";
/**
 * Loads everything the GEO report checks – only through cms.ts / cms-localized.ts – and runs it.
 * Used by the admin page /admin/seo. Reads only; no network, no AI services.
 */
import {
  getAllProducts, getCategories, getDeliveryZones, getExtras, getFaqs, getHomepage, getLandingPages, getOccasions, getOrders, getPages,
  getReviews, getSettings,
} from "@/lib/cms";
import { getContentTranslations, getFaqsIn, getSettingsIn } from "@/lib/cms-localized";
import { getAvailablePaymentMethods } from "@/lib/payments";
import { buildLlmsFull, buildLlmsTxt } from "@/lib/llms";
import { loadLlmsData } from "@/lib/llms-data";
import { getLocalNow } from "@/lib/delivery";
import { buildDashboard } from "@/lib/analytics-dashboard";
import { CHANNEL_LABELS, type Channel } from "@/lib/attribution";
import { OLD_PHONE } from "@/lib/content-updates-vienna-express";
import { routes } from "@/lib/urls";
import { DEFAULT_LOCALE, liveLocales } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { runGeoAudit, type GeoLocaleContent, type GeoReport } from "@/lib/geo/audit";
import robots from "@/app/robots";

/** Channels of AI assistants (bought orders are counted per channel on the order). */
export const AI_CHANNELS: Channel[] = ["chatgpt", "perplexity", "gemini", "copilot", "claude"];

export async function loadGeoReport(): Promise<GeoReport & { generatedAt: string; today: string }> {
  const locales = liveLocales();
  const [settings, zones, products, extras, reviews, orders, robotsTxt, llmsData, faqsDe, pages, homepage, categories, occasions] = await Promise.all([
    getSettings(), getDeliveryZones(false), getAllProducts(true), getExtras(false), getReviews(), getOrders(), robots(), loadLlmsData(),
    getFaqs(), getPages(), getHomepage(), getCategories(), getOccasions(),
  ]);
  const today = getLocalNow(settings.timezone || "Europe/Vienna").date;

  const localeContent: GeoLocaleContent[] = await Promise.all(locales.map(async (l) => {
    const [s, faqs, landingPages] = await Promise.all([getSettingsIn(l), getFaqsIn(l), getLandingPages(l)]);
    return { locale: l, settings: s, faqs, landingPages };
  }));
  localeContent.sort((a, b) => (a.locale === DEFAULT_LOCALE ? -1 : b.locale === DEFAULT_LOCALE ? 1 : 0));

  const documents: Record<string, unknown> = { settings, faqs: faqsDe, pages, homepage, products, categories, occasions };
  await Promise.all(locales.map(async (l) => {
    documents[l === DEFAULT_LOCALE ? "landing-pages" : `landing-pages-${l}`] = await getLandingPages(l);
    if (l !== DEFAULT_LOCALE) documents[`i18n-${l}`] = await getContentTranslations(l);
  }));

  const knownAmounts = [
    ...products.flatMap((p) => p.sizes.flatMap((s) => [s.price, ...(s.compareAtPrice ? [s.compareAtPrice] : [])])),
    ...extras.map((e) => e.price),
  ];
  const product = products.find((p) => p.active && !p.requestOnly) ?? products[0];
  const robotsProbePaths = [
    "/", "/llms.txt", "/llms-full.txt", "/sitemap.xml", routes.delivery, routes.faq, routes.shop,
    ...(product ? [routes.product(product.slug)] : []),
    ...locales.filter((l) => l !== DEFAULT_LOCALE).flatMap((l) => [localizePath(l, "/"), localizePath(l, routes.delivery), localizePath(l, routes.faq)]),
  ];

  const period = (days: number) => buildDashboard({ orders, today, days }).marketing.channels;
  const [c30, c90] = [period(30), period(90)];
  const aiChannels = AI_CHANNELS.map((key) => {
    const a = c30.find((r) => r.key === key);
    const b = c90.find((r) => r.key === key);
    return { key, label: CHANNEL_LABELS[key], orders30: a?.orders ?? 0, revenue30: a?.revenue ?? 0, orders90: b?.orders ?? 0, revenue90: b?.revenue ?? 0 };
  });

  const report = runGeoAudit({
    today, settings, zones,
    availablePayments: getAvailablePaymentMethods(settings).map((m) => ({ id: m.id, label: m.label })),
    robots: { rules: robotsTxt.rules, sitemap: robotsTxt.sitemap },
    robotsProbePaths,
    llmsTxt: buildLlmsTxt(llmsData),
    llmsFull: buildLlmsFull(llmsData),
    locales: localeContent,
    knownAmounts,
    reviews,
    documents,
    oldPhone: OLD_PHONE,
    aiChannels,
  });
  return { ...report, generatedAt: new Date().toISOString(), today };
}

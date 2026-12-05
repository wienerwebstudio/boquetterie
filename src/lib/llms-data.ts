import "server-only";
import { getAllProducts, getCategories, getDeliveryZones, getExtras, getFaqs, getLandingPages, getOccasions, getPages, getReviews, getSettings } from "@/lib/cms";
import { getFaqsIn } from "@/lib/cms-localized";
import type { LlmsData } from "@/lib/llms";
import { liveLocales } from "@/i18n/config";
import { isListableLandingPage } from "@/lib/sitemap-entries";
import { getAvailablePaymentMethods } from "@/lib/payments";
import { getLocalNow } from "@/lib/delivery";

export async function loadLlmsData(): Promise<LlmsData> {
  const locales = liveLocales();
  const hasEn = locales.includes("en");
  const [settings, products, categories, occasions, extras, zones, faqs, reviews, landingPages, pages, landingPagesEn, faqsEn] = await Promise.all([
    getSettings(), getAllProducts(), getCategories(), getOccasions(), getExtras(), getDeliveryZones(), getFaqs(), getReviews(), getLandingPages(), getPages(),
    hasEn ? getLandingPages("en") : Promise.resolve([]),
    hasEn ? getFaqsIn("en") : Promise.resolve([]),
  ]);
  return {
    settings, products, categories, occasions, extras, zones, faqs, reviews, landingPages, pages,
    locales, landingPagesEn: landingPagesEn.filter(isListableLandingPage),
    today: getLocalNow(settings.timezone || "Europe/Vienna").date,
    paymentMethods: getAvailablePaymentMethods(settings).map((m) => m.label),
    faqsEn,
  };
}

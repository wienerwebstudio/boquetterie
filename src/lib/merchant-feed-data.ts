import "server-only";
import { getCategoriesIn, getDeliveryZonesIn, getProductsIn, getSettingsIn } from "@/lib/cms-localized";
import { liveLocales } from "@/i18n/config";
import { getLocalNow } from "@/lib/delivery";
import { ordersPaused } from "@/lib/orders-paused";
import { merchantShippingRegions } from "@/lib/merchant-shipping";
import { buildMerchantFeed, type FeedLocale } from "@/lib/merchant-feed";

/** Response headers of the feeds: hourly CDN cache, never in the search index. */
export const MERCHANT_FEED_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
  "X-Robots-Tag": "noindex",
} as const;

/** The Merchant feed of a language from the live CMS data (through cms.ts); `null` when that language is not live. */
export async function loadMerchantFeed(locale: FeedLocale): Promise<string | null> {
  if (!liveLocales().includes(locale)) return null;
  const [products, zones, settings, categories] = await Promise.all([
    getProductsIn(locale), getDeliveryZonesIn(locale), getSettingsIn(locale), getCategoriesIn(locale),
  ]);
  return buildMerchantFeed({
    products, zones, settings, categories, locale,
    today: getLocalNow(settings.timezone).date,
    ordersPaused: ordersPaused(),
    shippingRegions: merchantShippingRegions(),
  });
}

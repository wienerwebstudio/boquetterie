import { loadMerchantFeed, MERCHANT_FEED_HEADERS } from "@/lib/merchant-feed-data";

/**
 * Google Merchant Center feed (German) – fetched by the Merchant Center on a schedule.
 * Rebuilt from the live CMS content at most once per hour. Setup: docs/seo/MERCHANT-CENTER.md.
 */
export const revalidate = 3600;

export async function GET() {
  const body = await loadMerchantFeed("de");
  if (body === null) return new Response("Not found", { status: 404 });
  return new Response(body, { headers: MERCHANT_FEED_HEADERS });
}

import { loadMerchantFeed, MERCHANT_FEED_HEADERS } from "@/lib/merchant-feed-data";

/**
 * Google Merchant Center feed (English texts, links to /en/product/…) – optional second data
 * source for Austria. Rebuilt at most once per hour. Setup: docs/seo/MERCHANT-CENTER.md.
 */
export const revalidate = 3600;

export async function GET() {
  const body = await loadMerchantFeed("en");
  if (body === null) return new Response("Not found", { status: 404 });
  return new Response(body, { headers: MERCHANT_FEED_HEADERS });
}

import type { DeliveryZone } from "@/types";

/**
 * One shipping price for Austria – used by the Google Merchant feed (`g:shipping`). Google Merchant
 * Center supports neither postal-code nor region shipping for Austria, so the zones (Vienna
 * 0 / 4,90 / 7,90 €, Lower Austria 20 €) cannot be expressed one by one. Google allows overstating
 * shipping, never understating it – so the price is the HIGHEST fee of the active zones.
 * Default: ALL active zones (never too low for any address the shop delivers to). The owners can
 * narrow it explicitly with `MERCHANT_FEED_SHIPPING_REGIONS=Wien` ("Option A", only together with
 * Ads location targeting; see docs/seo/MERCHANT-CENTER.md §3).
 * Always computed from the zones in the admin, never hard-coded. The organic JSON-LD carries no
 * shipping markup at all (src/lib/seo.tsx – no Ads targeting can limit free listings).
 */

/** Empty = all active zones. */
export const DEFAULT_SHIPPING_REGIONS: readonly string[] = [];

/** Regions (`DeliveryZone.region`) the advertised shipping price covers; `[]` = all active zones. */
export function merchantShippingRegions(raw: string | undefined = process.env.MERCHANT_FEED_SHIPPING_REGIONS): string[] {
  const list = (raw ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.length ? list : [...DEFAULT_SHIPPING_REGIONS];
}

export interface MerchantShipping {
  /** Highest delivery fee (incl. the cheapest selectable time window) in EUR. */
  price: number;
  /** Days between order and dispatch at most (max `leadDays` of the zones). */
  maxHandlingDays: number;
}

/** Fee a customer of this zone pays at least: zone fee + the cheapest active window surcharge. */
function zoneFee(z: DeliveryZone): number {
  const surcharges = z.windows.filter((w) => w.active).map((w) => w.surcharge);
  return z.fee + (surcharges.length ? Math.min(...surcharges) : 0);
}

/**
 * Highest fee of the active zones in `regions` (`[]` = all active zones). When no active zone
 * matches (e.g. a typo in the env var), all active zones count – overstating is allowed,
 * understating is not.
 * `null` when there is no active zone at all.
 */
export function merchantShipping(zones: DeliveryZone[], regions: string[] = merchantShippingRegions()): MerchantShipping | null {
  const active = zones.filter((z) => z.active);
  if (!active.length) return null;
  const wanted = new Set(regions.map((r) => r.toLowerCase()));
  const inScope = active.filter((z) => wanted.has(z.region.toLowerCase()));
  const used = inScope.length ? inScope : active;
  return {
    price: Math.round(Math.max(...used.map(zoneFee)) * 100) / 100,
    maxHandlingDays: Math.max(0, ...used.map((z) => z.leadDays)),
  };
}

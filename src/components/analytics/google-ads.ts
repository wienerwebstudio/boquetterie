"use client";
import { hasMarketingConsent } from "@/components/consent/store";

/**
 * Google Ads conversion tracking – only after consent in the "Marketing" category
 * (basic consent mode: nothing is requested from Google before that).
 *
 *   NEXT_PUBLIC_GOOGLE_ADS_ID              e.g. "AW-123456789"
 *   NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL  conversion label of the "Kauf" conversion
 *
 * The purchase is reported once per order from the order page right after checkout
 * (`?neu=1`), with the real order value and the order number as transaction id – Google
 * de-duplicates on that id, and a localStorage flag keeps reloads from sending it again.
 */

export const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "";
const PURCHASE_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL ?? "";

export const googleAdsConfigured = /^AW-\d+$/.test(GOOGLE_ADS_ID);

type ConsentValue = "granted" | "denied";
const adsConsent = (granted: boolean): Record<string, ConsentValue> => {
  const v: ConsentValue = granted ? "granted" : "denied";
  // ad_personalization stays denied: Blumora uses Google Ads only to measure purchases, not for remarketing.
  return { ad_storage: v, ad_user_data: v, ad_personalization: "denied" };
};

function ensureGtag() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    // gtag.js expects the `arguments` object on the dataLayer, hence a classic function.
    function gtag() {
      window.dataLayer!.push(arguments); // eslint-disable-line prefer-rest-params
    }
    window.gtag = gtag as (...args: unknown[]) => void;
  }
  return window.gtag;
}

let loaded = false;

/** Loads gtag.js for the Ads account (once) – call only with marketing consent. */
export function loadGoogleAds() {
  if (!googleAdsConfigured) return;
  // GA4 may already have set the consent defaults (incl. a granted analytics_storage) – never reset them.
  const fresh = !window.gtag;
  const gtag = ensureGtag();
  if (loaded) {
    gtag("consent", "update", adsConsent(true));
    return;
  }
  loaded = true;
  if (fresh) gtag("consent", "default", { ...adsConsent(false), analytics_storage: "denied", wait_for_update: 500 });
  gtag("consent", "update", adsConsent(true));
  gtag("js", new Date());
  // Conversion measurement only – no remarketing lists / personalised ads (not covered by the privacy policy).
  gtag("config", GOOGLE_ADS_ID, { allow_ad_personalization_signals: false });
  if (!document.querySelector('script[data-bl-analytics="google-ads"]')) {
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID)}`;
    s.dataset.blAnalytics = "google-ads";
    document.head.appendChild(s);
  }
}

/** Consent withdrawn: deny ad storage and remove Google Ads cookies (best-effort). */
export function disableGoogleAds(removeCookies: (match: (name: string) => boolean) => void) {
  if (!loaded) return;
  window.gtag?.("consent", "update", adsConsent(false));
  removeCookies((n) => n.startsWith("_gcl_") || n === "_gac" || n.startsWith("_gac_"));
}

const sentKey = (orderId: string) => `bl-ads-purchase:${orderId}`;

/**
 * Reports one purchase. Returns true when it was sent now. Nothing happens without
 * consent, without configuration or when this order was already reported in this browser.
 */
export function reportPurchase(order: { id: string; value: number; currency: string }): boolean {
  if (!googleAdsConfigured || !PURCHASE_LABEL || !hasMarketingConsent()) return false;
  try {
    if (window.localStorage.getItem(sentKey(order.id))) return false;
  } catch {
    /* storage blocked – Google still de-duplicates on transaction_id */
  }
  loadGoogleAds();
  window.gtag!("event", "conversion", {
    send_to: `${GOOGLE_ADS_ID}/${PURCHASE_LABEL}`,
    value: Math.round(order.value * 100) / 100,
    currency: order.currency,
    transaction_id: order.id,
  });
  try {
    window.localStorage.setItem(sentKey(order.id), new Date().toISOString());
  } catch {
    /* ignore */
  }
  return true;
}

"use client";
import { useEffect } from "react";
import { useConsent } from "@/components/consent/store";
import { reportPurchase } from "@/components/analytics/google-ads";

/**
 * Mounted on the order page right after a paid checkout (`?neu=1`): reports the purchase
 * to Google Ads once – also when the visitor only gives marketing consent on this page.
 */
export function AdsPurchase({ id, value, currency }: { id: string; value: number; currency: string }) {
  const marketing = useConsent((s) => s.hydrated && Boolean(s.consent?.marketing));
  useEffect(() => {
    if (marketing) reportPurchase({ id, value, currency });
  }, [marketing, id, value, currency]);
  return null;
}

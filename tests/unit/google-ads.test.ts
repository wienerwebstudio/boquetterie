import { beforeEach, describe, expect, it, vi } from "vitest";

type W = { dataLayer: unknown[]; gtag?: (...a: unknown[]) => void; localStorage: Storage };

function fakeWindow(): W {
  const store = new Map<string, string>();
  return {
    dataLayer: [],
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage,
  };
}

describe("Google Ads purchase conversion", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_ID", "AW-111");
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL", "LabelX");
    const w = fakeWindow();
    vi.stubGlobal("window", w);
    vi.stubGlobal("document", { querySelector: () => null, createElement: () => ({ dataset: {} }), head: { appendChild: () => undefined } });
  });

  const events = () =>
    ((globalThis as unknown as { window: W }).window.dataLayer as IArguments[]).map((a) => Array.from(a)).filter((a) => a[0] === "event");

  it("sends nothing without marketing consent", async () => {
    const { useConsent } = await import("@/components/consent/store");
    useConsent.setState({ consent: { analytics: true, marketing: false } as never, hydrated: true });
    const { reportPurchase } = await import("@/components/analytics/google-ads");
    expect(reportPurchase({ id: "BQ-1", value: 65.9, currency: "EUR" })).toBe(false);
    expect(events()).toHaveLength(0);
  });

  it("with consent: one conversion per order with value, currency and order number", async () => {
    const { useConsent } = await import("@/components/consent/store");
    useConsent.setState({ consent: { analytics: false, marketing: true } as never, hydrated: true });
    const { reportPurchase } = await import("@/components/analytics/google-ads");
    expect(reportPurchase({ id: "BQ-2", value: 73.8, currency: "EUR" })).toBe(true);
    expect(reportPurchase({ id: "BQ-2", value: 73.8, currency: "EUR" })).toBe(false); // reload
    expect(events()).toEqual([["event", "conversion", { send_to: "AW-111/LabelX", value: 73.8, currency: "EUR", transaction_id: "BQ-2" }]]);
    const consent = ((globalThis as unknown as { window: W }).window.dataLayer as IArguments[]).map((a) => Array.from(a)).filter((a) => a[0] === "consent");
    expect(consent[0]).toEqual(["consent", "default", expect.objectContaining({ ad_storage: "denied", ad_user_data: "denied" })]);
    expect(consent[1]).toEqual(["consent", "update", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "denied" }]);
  });
});

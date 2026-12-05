import { afterEach, describe, expect, it, vi } from "vitest";
import { indexNowKey, indexNowUrlsFor, INDEXNOW_ENDPOINT, submitIndexNow } from "@/lib/indexnow";
import { GET } from "@/app/indexnow-key.txt/route";

const SITE = "https://blumora.at";
const KEY = "0123456789abcdef0123456789abcdef";

afterEach(() => vi.unstubAllEnvs());

describe("indexNowKey", () => {
  it("is off without a valid key", () => {
    expect(indexNowKey({})).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: "" })).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: "short" })).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: "has spaces in it" })).toBeNull();
    expect(indexNowKey({ INDEXNOW_KEY: ` ${KEY} ` })).toBe(KEY);
  });
});

describe("indexNowUrlsFor", () => {
  it("lists a product in every given language", () => {
    expect(indexNowUrlsFor("products", { slug: "amour", active: true }, `${SITE}/`, ["de", "en", "tr"])).toEqual([
      `${SITE}/produkt/amour`, `${SITE}/en/product/amour`, `${SITE}/tr/urun/amour`,
    ]);
    expect(indexNowUrlsFor("products", { slug: "amour", active: false }, SITE, ["de"])).toEqual([]);
  });

  it("maps German topic pages, FAQ and delivery zones to their public pages; nothing for other collections", () => {
    expect(indexNowUrlsFor("landing-pages", { slug: "blumenversand-wien" }, SITE, ["de", "en"])).toEqual([`${SITE}/blumenversand-wien`]);
    expect(indexNowUrlsFor("faqs", { id: "f-payment" }, SITE, ["de", "en"])).toEqual([`${SITE}/faq`, `${SITE}/en/faq`]);
    expect(indexNowUrlsFor("delivery-zones", { id: "wien" }, SITE, ["de", "en"])).toEqual([`${SITE}/lieferung`, `${SITE}/en/delivery`]);
    for (const c of ["coupons", "reviews", "partners", "extras"]) expect(indexNowUrlsFor(c, { id: "x", slug: "x" }, SITE, ["de"])).toEqual([]);
  });
});

describe("submitIndexNow", () => {
  it("sends nothing without a key, for local sites or foreign URLs", async () => {
    const fetchImpl = vi.fn();
    expect(await submitIndexNow([`${SITE}/faq`], SITE, { key: null, fetchImpl })).toEqual({ sent: false, reason: "no-key" });
    expect((await submitIndexNow(["http://localhost:3000/faq"], "http://localhost:3000", { key: KEY, fetchImpl })).sent).toBe(false);
    expect(await submitIndexNow(["https://example.com/x"], SITE, { key: KEY, fetchImpl })).toEqual({ sent: false, reason: "no-urls" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("is a no-op when INDEXNOW_KEY is not set", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    const fetchImpl = vi.fn();
    expect((await submitIndexNow([`${SITE}/faq`], SITE, { fetchImpl })).sent).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts host, key, key location and the unique URLs of the shop host", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 202 }));
    const res = await submitIndexNow([`${SITE}/faq`, `${SITE}/faq`, `${SITE}/en/faq`, "https://other.at/x"], SITE, { key: KEY, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(res).toEqual({ sent: true, status: 202 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(INDEXNOW_ENDPOINT);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      host: "blumora.at", key: KEY, keyLocation: `${SITE}/indexnow-key.txt`, urlList: [`${SITE}/faq`, `${SITE}/en/faq`],
    });
  });

  it("never throws on network errors", async () => {
    const fetchImpl = vi.fn(async () => { throw new Error("offline"); });
    expect(await submitIndexNow([`${SITE}/faq`], SITE, { key: KEY, fetchImpl: fetchImpl as unknown as typeof fetch })).toEqual({ sent: false, reason: "network" });
  });
});

describe("/indexnow-key.txt", () => {
  it("is 404 without a key and serves the key as text when configured", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    expect(GET().status).toBe(404);
    vi.stubEnv("INDEXNOW_KEY", KEY);
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(await res.text()).toBe(KEY);
  });
});

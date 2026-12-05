import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateKeyPairSync, createVerify } from "node:crypto";

vi.mock("server-only", () => ({}));

/* In-memory data documents instead of the real store (cms.ts is the only data layer). */
const docs = new Map<string, unknown>();
vi.mock("@/lib/cms", () => ({
  getSeoGscMeta: async () => docs.get("seo-gsc-meta") ?? {},
  saveSeoGscMeta: async (v: unknown) => void docs.set("seo-gsc-meta", v),
  getSeoGscDaily: async () => docs.get("seo-gsc-daily") ?? [],
  saveSeoGscDaily: async (v: unknown) => void docs.set("seo-gsc-daily", v),
  getSeoShard: async (kind: string, month: string) => docs.get(`seo-gsc-${kind}-${month}`) ?? null,
  saveSeoShard: async (s: { kind: string; month: string }) => void docs.set(`seo-gsc-${s.kind}-${s.month}`, s),
  getSeoInspections: async () => [],
  saveSeoInspections: async () => undefined,
}));
vi.mock("@/lib/sitemap-data", () => ({ loadSitemapData: async () => { throw new Error("not used"); } }));

const { buildAssertion, clearTokenCache, getAccessToken, GSC_SCOPE, parseServiceAccount } = await import("@/lib/seo/jwt");
const { gscConfig, listSitemaps, querySearchAnalytics, ROW_LIMIT } = await import("@/lib/seo/gsc-api");
const { runSeoSync, toDayRows } = await import("@/lib/seo/sync");
const { decodeShard } = await import("@/lib/seo/shards");

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
const keyJson = JSON.stringify({ type: "service_account", client_email: "seo@test-project.iam.gserviceaccount.com", private_key: privateKey, token_uri: "https://oauth2.googleapis.com/token" });
const env = { GSC_SERVICE_ACCOUNT_JSON: keyJson, GSC_SITE_URL: "sc-domain:blumora.at" };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const decode = (part: string) => JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));

beforeEach(() => {
  clearTokenCache();
  docs.clear();
});

describe("service account JWT", () => {
  it("reads the key as raw JSON (escaped newlines) or Base64; rejects junk", () => {
    expect(parseServiceAccount(keyJson)?.client_email).toBe("seo@test-project.iam.gserviceaccount.com");
    expect(parseServiceAccount(Buffer.from(keyJson).toString("base64"))?.private_key).toContain("BEGIN PRIVATE KEY");
    const escaped = keyJson.replace(/\\n/g, "\\\\n");
    expect(parseServiceAccount(escaped)?.private_key).toBe(privateKey);
    expect(parseServiceAccount("")).toBeNull();
    expect(parseServiceAccount("{\"client_email\":\"x\"}")).toBeNull();
    expect(parseServiceAccount("not json")).toBeNull();
  });

  it("signs RS256 with the read-only scope and exp = iat + 3600", () => {
    const sa = parseServiceAccount(keyJson)!;
    const jwt = buildAssertion(sa, 1_700_000_000);
    const [h, c, s] = jwt.split(".");
    expect(decode(h)).toEqual({ alg: "RS256", typ: "JWT" });
    expect(decode(c)).toEqual({ iss: sa.client_email, scope: GSC_SCOPE, aud: "https://oauth2.googleapis.com/token", iat: 1_700_000_000, exp: 1_700_003_600 });
    expect(GSC_SCOPE).toBe("https://www.googleapis.com/auth/webmasters.readonly");
    const verify = createVerify("RSA-SHA256");
    verify.update(`${h}.${c}`);
    expect(verify.verify(publicKey, Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64"))).toBe(true);
  });

  it("caches the access token until shortly before it expires", async () => {
    const sa = parseServiceAccount(keyJson)!;
    const fetchImpl = vi.fn(async () => json({ access_token: "tok", expires_in: 3600 }));
    expect(await getAccessToken(sa, { fetchImpl, now: 0 })).toBe("tok");
    await getAccessToken(sa, { fetchImpl, now: 1000 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await getAccessToken(sa, { fetchImpl, now: 3_550_000 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe("Search Console API client", () => {
  it("is off without both env variables", () => {
    expect(gscConfig({})).toBeNull();
    expect(gscConfig({ GSC_SITE_URL: "sc-domain:blumora.at" })).toBeNull();
    expect(gscConfig({ GSC_SERVICE_ACCOUNT_JSON: keyJson })).toBeNull();
    expect(gscConfig(env)?.siteUrl).toBe("sc-domain:blumora.at");
  });

  it("encodes sc-domain properties, asks for 25,000 rows and pages until a short page", async () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("oauth2")) return json({ access_token: "tok", expires_in: 3600 });
      const body = JSON.parse(String(init?.body));
      calls.push({ url, body });
      const n = body.startRow === 0 ? ROW_LIMIT : 3;
      return json({ rows: Array.from({ length: n }, (_, i) => ({ keys: [`q${i}`], clicks: 0, impressions: 1, ctr: 0, position: 10 })) });
    });
    const rows = await querySearchAnalytics(gscConfig(env)!, { startDate: "2026-11-01", endDate: "2026-11-30", dimensions: ["query"] }, { fetchImpl });
    expect(rows).toHaveLength(ROW_LIMIT + 3);
    expect(calls[0].url).toBe("https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Ablumora.at/searchAnalytics/query");
    expect(calls[0].body).toMatchObject({ rowLimit: 25000, startRow: 0, type: "web", dataState: "final" });
    expect(calls[1].body.startRow).toBe(25000);
  });

  it("throws a status-only error (no body) on 403", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetchImpl = vi.fn(async (url: string) => (url.includes("oauth2") ? json({ access_token: "tok" }) : json({ error: { message: "user@example.com has no access" } }, 403)));
    await expect(listSitemaps(gscConfig(env)!, { fetchImpl })).rejects.toThrow("Search Console sitemaps: HTTP 403");
    log.mockRestore();
  });
});

describe("daily sync", () => {
  it("skips without env and never calls fetch", async () => {
    const fetchImpl = vi.fn();
    expect(await runSeoSync({ env: {}, fetchImpl })).toEqual({ ok: true, skipped: "no-gsc" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("normalises and merges API rows", () => {
    const rows = toDayRows([
      { keys: ["2026-11-03", "Blumen Wien", "https://blumora.at/de/blumen/"], clicks: 1, impressions: 10, ctr: 0.1, position: 10 },
      { keys: ["2026-11-03", "blumen wien", "https://blumora.at/blumen"], clicks: 0, impressions: 30, ctr: 0, position: 20 },
    ], "qp");
    expect(rows).toEqual([{ date: "2026-11-03", a: "blumen wien", b: "/blumen", clicks: 1, impressions: 40, position: 17.5 }]);
    expect(toDayRows([{ keys: ["2026-11-03", "aut", "https://blumora.at/en"], clicks: 1, impressions: 2, ctr: 0, position: 3 }], "cp")[0].a).toBe("AUT");
  });

  it("stores daily totals, replaces the recent days and backfills one month per run", async () => {
    const queries: { dims: string; start: string; end: string }[] = [];
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("oauth2")) return json({ access_token: "tok", expires_in: 3600 });
      if (url.endsWith("/sitemaps")) return json({ sitemap: [{ path: "https://blumora.at/sitemap.xml", errors: "0", warnings: "1", contents: [{ type: "web", submitted: "2646", indexed: "0" }] }] });
      const b = JSON.parse(String(init?.body));
      queries.push({ dims: b.dimensions.join(","), start: b.startDate, end: b.endDate });
      if (b.dimensions.join() === "date") return json({ rows: [{ keys: ["2026-10-15"], clicks: 1, impressions: 50, ctr: 0.02, position: 30 }, { keys: ["2026-12-02"], clicks: 3, impressions: 120, ctr: 0.025, position: 25 }] });
      const page = b.dimensions[1] === "query" ? "flower delivery vienna" : "aut";
      return json({ rows: [{ keys: [b.endDate, page, "https://blumora.at/en"], clicks: 1, impressions: 10, ctr: 0.1, position: 20 }] });
    });
    const now = new Date("2026-12-05T08:00:00Z");
    const r1 = await runSeoSync({ env, fetchImpl, now });
    expect(r1).toMatchObject({ ok: true, lastFinalDate: "2026-12-02", days: 5, backfilled: "2026-11" });
    expect(queries.filter((q) => q.dims === "date,query,page").map((q) => [q.start, q.end])).toEqual([["2026-11-28", "2026-12-02"], ["2026-11-01", "2026-11-27"]]);
    expect(docs.get("seo-gsc-daily")).toHaveLength(2);
    const meta = docs.get("seo-gsc-meta") as { backfillCursor: string; backfillDone: boolean; sitemaps: { submitted: number; warnings: number }[] };
    expect(meta.backfillCursor).toBe("2026-10");
    expect(meta.backfillDone).toBe(false);
    expect(meta.sitemaps[0]).toMatchObject({ submitted: 2646, warnings: 1 });
    expect(decodeShard(docs.get("seo-gsc-qp-2026-12") as never)).toHaveLength(1);

    // Second run: same recent days replaced (not doubled), next month backfilled, then done (data starts 2026-10-15).
    queries.length = 0;
    const r2 = await runSeoSync({ env, fetchImpl, now });
    expect(r2).toMatchObject({ ok: true, backfilled: "2026-10" });
    expect(queries.filter((q) => q.dims === "date,query,page").map((q) => [q.start, q.end])).toEqual([["2026-11-28", "2026-12-02"], ["2026-10-15", "2026-10-31"]]);
    expect(decodeShard(docs.get("seo-gsc-qp-2026-12") as never)).toHaveLength(1);
    expect((docs.get("seo-gsc-meta") as { backfillDone: boolean }).backfillDone).toBe(true);
  });

  it("stores only status and path when Google refuses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fetchImpl = vi.fn(async (url: string) => (url.includes("oauth2") ? json({ access_token: "tok" }) : json({ error: "secret detail" }, 403)));
    const r = await runSeoSync({ env, fetchImpl, now: new Date("2026-12-05T08:00:00Z") });
    expect(r).toEqual({ ok: false, status: 403, path: "searchAnalytics/query" });
    expect((docs.get("seo-gsc-meta") as { lastError: unknown }).lastError).toMatchObject({ status: 403, path: "searchAnalytics/query" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret detail");
    log.mockRestore();
  });
});

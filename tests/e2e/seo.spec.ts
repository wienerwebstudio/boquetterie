import { expect, test, type APIRequestContext } from "@playwright/test";

/**
 * SEO regression checks on the raw HTML (no JavaScript runs – what a crawler without
 * rendering sees): status codes, one H1 inside <main> before the footer, canonical,
 * robots, hreflang, redirects and the sitemap index. Runs against the fixture catalogue
 * (CONTENT_OVERLAY_DIR=tests/fixtures/content), hence the product "amour".
 */

async function html(request: APIRequestContext, path: string) {
  const res = await request.get(path, { maxRedirects: 0 });
  return { status: res.status(), body: await res.text(), headers: res.headers() };
}

const canonicalOf = (body: string) => /<link rel="canonical" href="([^"]+)"/.exec(body)?.[1] ?? null;
const robotsOf = (body: string) => /<meta name="robots" content="([^"]+)"/.exec(body)?.[1] ?? null;
const hreflangCount = (body: string) => (body.match(/<link rel="alternate" hrefLang="/gi) ?? []).length;

/**
 * hreflang: true = full language set (> 20 links); false = none; "group" = topic page with
 * equivalents in other languages (src/lib/landing-hreflang.ts) – the set depends on which
 * members pass the quality gate in the fixture catalogue, so only "includes itself" is checked.
 */
const INDEXABLE: { path: string; hreflang: boolean | "group" }[] = [
  { path: "/", hreflang: true },
  { path: "/en", hreflang: true },
  { path: "/blumen", hreflang: true },
  { path: "/blumen/rosen", hreflang: true },
  { path: "/anlaesse/geburtstag", hreflang: true },
  { path: "/en/flowers", hreflang: true },
  { path: "/produkt/amour", hreflang: true },
  { path: "/en/product/amour", hreflang: true },
  { path: "/blumenversand-wien", hreflang: "group" },
  { path: "/en/send-flowers-vienna", hreflang: "group" },
];

for (const { path, hreflang } of INDEXABLE) {
  test(`SEO-Grundlagen im Roh-HTML: ${path}`, async ({ request }) => {
    const { status, body } = await html(request, path);
    expect(status).toBe(200);

    const main = body.indexOf("<main");
    const footer = body.indexOf("<footer");
    const h1s = [...body.matchAll(/<h1[\s>]/g)].map((m) => m.index ?? -1);
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toBeGreaterThan(main);
    expect(h1s[0]).toBeLessThan(footer);
    // Not delivered as a hidden streaming fragment (loading.tsx) behind the footer.
    expect(body).not.toMatch(/<div hidden id="S:\d+">[\s\S]*?<h1/);

    const canonical = canonicalOf(body);
    expect(canonical && new URL(canonical, "https://blumora.at").pathname).toBe(path);
    expect(robotsOf(body) ?? "index").not.toContain("noindex");
    if (hreflang === "group") {
      if (hreflangCount(body) > 0) expect(body).toMatch(new RegExp(`<link rel="alternate" hrefLang="[a-z-]+" href="https://blumora\\.at${path}"`, "i"));
    } else if (hreflang) expect(hreflangCount(body)).toBeGreaterThan(20);
    else expect(hreflangCount(body)).toBe(0);
  });
}

test("Filter-Varianten sind noindex mit Canonical auf die Basis-URL, Tracking-Parameter nicht", async ({ request }) => {
  const filtered = await html(request, "/blumen?anlass=liebe");
  expect(robotsOf(filtered.body)).toContain("noindex");
  expect(new URL(canonicalOf(filtered.body)!, "https://blumora.at").pathname).toBe("/blumen");

  const tracked = await html(request, "/blumen/rosen?utm_source=chatgpt.com");
  expect(robotsOf(tracked.body) ?? "index").not.toContain("noindex");
  expect(new URL(canonicalOf(tracked.body)!, "https://blumora.at").pathname).toBe("/blumen/rosen");
});

test("Suche ist noindex, unbekannte URLs liefern 404", async ({ request }) => {
  expect(robotsOf((await html(request, "/suche?q=rosen")).body)).toContain("noindex");
  expect((await html(request, "/gibtsnicht")).status).toBe(404);
  expect((await html(request, "/blumen/gibtsnicht")).status).toBe(404);
});

test("Slash am Ende und /de/… leiten dauerhaft um", async ({ request }) => {
  const slash = await html(request, "/blumen/");
  expect(slash.status).toBe(308);
  expect(new URL(slash.headers.location, "https://blumora.at").pathname).toBe("/blumen");
  const de = await html(request, "/de/blumen");
  expect(de.status).toBe(308);
  expect(new URL(de.headers.location, "https://blumora.at").pathname).toBe("/blumen");
});

test("Startseite und /lieferung verlinken die Themenseiten der Sprache", async ({ request }) => {
  expect((await html(request, "/")).body).toContain('href="/blumenversand-wien"');
  expect((await html(request, "/en")).body).toContain('href="/en/send-flowers-vienna"');
  expect((await html(request, "/lieferung")).body).toContain('href="/blumen-heute-liefern-wien"');
});

test("Themenseiten laden keine Produktbilder unterhalb des Heros vor", async ({ request }) => {
  const { body } = await html(request, "/blumenversand-wien");
  const preloads = body.match(/<link rel="preload"[^>]*as="image"[^>]*>/g) ?? [];
  expect(preloads.length).toBeLessThanOrEqual(2);
});

test("/sitemap.xml ist ein Sitemap-Index, jede Kind-Sitemap antwortet mit gültigem XML", async ({ request }) => {
  const index = await html(request, "/sitemap.xml");
  expect(index.status).toBe(200);
  expect(index.body).toContain("<sitemapindex");
  const children = [...index.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(children).toContain("/sitemaps/de-core.xml");
  expect(children).toContain("/sitemaps/en-landing.xml");
  for (const child of children.slice(0, 6)) {
    const res = await html(request, child);
    expect(res.status, child).toBe(200);
    expect(res.body, child).toMatch(/^<\?xml[\s\S]*<urlset[\s\S]*<\/urlset>\s*$/);
  }
  const landing = await html(request, "/sitemaps/en-landing.xml");
  expect(landing.body).toContain("/en/send-flowers-vienna</loc>");
  expect((await html(request, "/sitemaps/xx-core.xml")).status).toBe(404);
});

test("robots.txt sperrt private Bereiche und nennt die Sitemap", async ({ request }) => {
  const { status, body } = await html(request, "/robots.txt");
  expect(status).toBe(200);
  for (const p of ["/admin", "/api", "/checkout", "/konto", "/warenkorb"]) expect(body).toContain(`Disallow: ${p}`);
  expect(body).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
});

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import settingsJson from "../../content/settings.json";
import productsJson from "../../content/products.json";
import categoriesJson from "../../content/categories.json";
import landingDe from "../../content/landing-pages.json";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/cms", () => ({ getSettings: async () => settingsJson }));

import robots from "@/app/robots";
import { AI_AND_SEARCH_CRAWLERS, isAllowed, parseRobotsTxt, patternMatches, type RobotsRule } from "@/lib/geo/robots-eval";
import { LIVE_LOCALES } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { routes } from "@/lib/urls";

const slugsOf = (locale: string): string[] => {
  if (locale === "de") return (landingDe as { slug: string }[]).map((p) => p.slug);
  try {
    return (JSON.parse(readFileSync(new URL(`../../content/landing-pages-${locale}.json`, import.meta.url), "utf8")) as { slug: string }[]).map((p) => p.slug);
  } catch {
    return [];
  }
};

describe("robots.txt", () => {
  it("blocks private areas, never the site root, and names the sitemap index", async () => {
    const r = await robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const all = rules.find((x) => x.userAgent === "*")!;
    const disallow = ([] as string[]).concat(all.disallow ?? []);
    for (const p of ["/admin", "/api", "/checkout", "/konto", "/warenkorb", "/partner"]) expect(disallow).toContain(p);
    expect(disallow).not.toContain("/");
    expect(disallow.some((p) => p === "" || p === "/*")).toBe(false);
    expect(r.sitemap).toBe("https://blumora.at/sitemap.xml");
  });

  it("has one group for all crawlers (a bot-specific group would drop the disallow list)", async () => {
    const r = await robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    expect(rules).toHaveLength(1);
    expect(rules[0].userAgent).toBe("*");
  });

  it("blocks the localized cart, checkout and account pages", async () => {
    const r = await robots();
    for (const path of ["/en/cart", "/en/checkout", "/tr/sepet", "/en/konto", "/fr/panier"]) expect(isAllowed(r.rules, "Googlebot", path), path).toBe(false);
  });

  it("lets every AI and search crawler read all public content in every language", async () => {
    const r = await robots();
    const product = (productsJson as { slug: string; active: boolean }[]).find((p) => p.active)!.slug;
    const fixed = ["/", "/llms.txt", "/llms-full.txt", "/sitemap.xml", "/robots.txt", "/en", "/lieferung", "/en/delivery", "/faq", routes.product(product), "/impressum"];
    for (const bot of AI_AND_SEARCH_CRAWLERS) for (const path of fixed) expect(isAllowed(r.rules, bot, path), `${bot} ${path}`).toBe(true);

    const contentPaths = [
      routes.home, routes.shop, routes.occasions, routes.delivery, routes.faq, routes.about, routes.contact, routes.business,
      routes.customRequest, routes.extras, routes.giftFinder, routes.press, routes.product(product),
      ...(categoriesJson as { slug: string }[]).map((c) => routes.category(c.slug)),
    ];
    for (const locale of LIVE_LOCALES) {
      const paths = [...contentPaths.map((p) => localizePath(locale, p)), ...slugsOf(locale).map((s) => localizePath(locale, `/${s}`))];
      for (const path of paths) expect(isAllowed(r.rules, "OAI-SearchBot", path), path).toBe(true);
    }
  });
});

describe("robots evaluation (RFC 9309)", () => {
  const rules: RobotsRule[] = [
    { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    { userAgent: "GPTBot", disallow: "/" },
    { userAgent: "Googlebot", disallow: "/private" },
  ];

  it("uses the most specific group and ignores the * group for it", () => {
    expect(isAllowed(rules, "GPTBot", "/")).toBe(false);
    expect(isAllowed(rules, "gptbot", "/llms.txt")).toBe(false);
    expect(isAllowed(rules, "OAI-SearchBot", "/llms.txt")).toBe(true);
    expect(isAllowed(rules, "OAI-SearchBot", "/admin/x")).toBe(false);
    expect(isAllowed(rules, "Googlebot", "/admin")).toBe(true); // own group without /admin
    expect(isAllowed(rules, "Googlebot-News", "/private/x")).toBe(false); // prefix group
  });

  it("longest match wins, allow wins a tie, $ and * work", () => {
    const r: RobotsRule = { userAgent: "*", allow: ["/shop/public"], disallow: ["/shop", "/*.pdf$"] };
    expect(isAllowed(r, "x", "/shop/a")).toBe(false);
    expect(isAllowed(r, "x", "/shop/public/a")).toBe(true);
    expect(isAllowed(r, "x", "/doc.pdf")).toBe(false);
    expect(isAllowed(r, "x", "/doc.pdf?x=1")).toBe(true);
    expect(isAllowed({ userAgent: "*", allow: "/a", disallow: "/a" }, "x", "/a")).toBe(true);
    expect(isAllowed({ userAgent: "*", disallow: "" }, "x", "/a")).toBe(true);
    expect(patternMatches("/a*b$", "/a/x/b")).toBe(true);
  });

  it("parses robots.txt text with shared user-agent lines and comments", () => {
    const { rules: parsed, sitemaps } = parseRobotsTxt("User-Agent: *\nAllow: /\nDisallow: /admin # private\n\nUser-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\nSitemap: https://blumora.at/sitemap.xml\n");
    expect(parsed).toHaveLength(2);
    expect(isAllowed(parsed, "CCBot", "/")).toBe(false);
    expect(isAllowed(parsed, "OAI-SearchBot", "/")).toBe(true);
    expect(isAllowed(parsed, "OAI-SearchBot", "/admin")).toBe(false);
    expect(sitemaps).toEqual(["https://blumora.at/sitemap.xml"]);
  });
});

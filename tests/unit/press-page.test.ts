import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import fs from "node:fs";
import path from "node:path";
import { addMissingPageTranslation, CONTENT_MIGRATIONS, runContentMigrations } from "@/lib/content-migrations";
import type { DocumentStore, StoreKind } from "@/lib/store";
import { localizePath, resolvePublicPath, switchLocalePath } from "@/i18n/paths";
import { buildSitemapEntries, type SitemapData } from "@/lib/sitemap-entries";
import { isPressLocale, PRESS_SLUG } from "@/lib/press-page";
import { routes } from "@/lib/urls";
import { pageTypeFromPath } from "@/components/analytics/event-props";
import type { CmsPage } from "@/types";

const read = <T,>(n: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${n}.json`), "utf8")) as T;
const repoPages = read<CmsPage[]>("pages");
const repoEn = read<{ pages: Record<string, { title: string; sections: { heading?: string; paragraphs: string[] }[] }> }>("i18n-en");
const press = repoPages.find((p) => p.slug === PRESS_SLUG)!;

function memoryStore(content: Record<string, unknown>): DocumentStore & { docs: Map<string, unknown> } {
  const docs = new Map<string, unknown>(Object.entries(content).map(([k, v]) => [`content/${k}`, structuredClone(v)]));
  return {
    name: "postgres", docs,
    async get<T>(kind: StoreKind, name: string) { return (docs.has(`${kind}/${name}`) ? structuredClone(docs.get(`${kind}/${name}`)) : null) as T | null; },
    async set(kind: StoreKind, name: string, value: unknown) { docs.set(`${kind}/${name}`, structuredClone(value)); },
    async canWriteData() { return true; },
  };
}

describe("press page content (OP-08)", () => {
  it("exists in German and English with the same sections, without placeholders or unverified claims", () => {
    expect(press).toBeTruthy();
    expect(press.placeholder).toBeFalsy();
    const en = repoEn.pages[PRESS_SLUG];
    expect(en.sections).toHaveLength(press.sections.length);
    for (const text of [JSON.stringify(press), JSON.stringify(en)]) {
      expect(text).not.toMatch(/\[…\]|Platzhalter|Placeholder/);
      expect(text).not.toMatch(/Bekannt aus|As seen in|Testsieger|garantiert|guaranteed/i);
      expect(text).toContain("23");
      expect(text).toContain("25");
      expect(text).toContain("office@blumora.at");
      // GEO.md §5 / O-7: no reference to the old domain until a lawyer has cleared it (EU word mark).
      expect(text).not.toMatch(/bloomery/i);
    }
    expect(press.seo.title.length).toBeLessThanOrEqual(60);
    expect(press.seo.description.length).toBeLessThanOrEqual(160);
    // Logo links point at files that exist.
    for (const file of JSON.stringify(press).match(/\/images\/brand\/[a-z-]+\.png/g) ?? []) {
      expect(fs.existsSync(path.join(process.cwd(), "public", file)), file).toBe(true);
    }
  });
});

describe("press page URLs", () => {
  it("is /presse in German and /en/press in English", () => {
    expect(routes.press).toBe("/presse");
    expect(localizePath("en", routes.press)).toBe("/en/press");
    expect(resolvePublicPath("/en/press")?.internal).toBe("/en/presse");
    expect(resolvePublicPath("/en/presse")?.redirect).toBe("/en/press");
    expect(resolvePublicPath("/presse")?.internal).toBe("/de/presse");
    expect(switchLocalePath("/presse", "en")).toBe("/en/press");
    expect(pageTypeFromPath("/presse")).toBe("other");
  });

  it("is indexed only in its translated languages", () => {
    expect(isPressLocale("de")).toBe(true);
    expect(isPressLocale("en")).toBe(true);
    expect(isPressLocale("tr")).toBe(false);
  });

  it("is listed in the German and English core sitemaps when it has content", () => {
    const data: SitemapData = {
      siteUrl: "https://blumora.at", products: [], categories: [], occasions: [], landingPages: {}, legalPaths: [], subscriptionEnabled: false,
    };
    const urls = (d: SitemapData) => buildSitemapEntries(d, ["de", "en", "tr"]).map((e) => e.url);
    expect(urls(data)).not.toContain("https://blumora.at/presse");
    const listed = buildSitemapEntries({ ...data, pressPage: true }, ["de", "en", "tr"]).filter((e) => e.url.includes("/press"));
    expect(listed.map((e) => [e.url, e.group])).toEqual([
      ["https://blumora.at/presse", "de-core"],
      ["https://blumora.at/en/press", "en-core"],
    ]);
    expect(listed[0].alternates).toMatchObject({ en: "https://blumora.at/en/press", "x-default": "https://blumora.at/presse" });
  });
});

describe("content migration 2026-12-05-seo-press-page", () => {
  const m = CONTENT_MIGRATIONS.find((x) => x.id === "2026-12-05-seo-press-page")!;

  it("adds the page and its English translation to a database that lacks them", async () => {
    const store = memoryStore({ pages: repoPages.filter((p) => p.slug !== PRESS_SLUG), "i18n-en": { pages: { kontakt: { title: "Contact" } } } });
    expect(await runContentMigrations(store, [m])).toEqual([m.id]);
    const pages = store.docs.get("content/pages") as CmsPage[];
    expect(pages.find((p) => p.slug === PRESS_SLUG)).toEqual(press);
    const en = store.docs.get("content/i18n-en") as { pages: Record<string, unknown> };
    expect(en.pages.kontakt).toEqual({ title: "Contact" });
    expect(en.pages[PRESS_SLUG]).toEqual(repoEn.pages[PRESS_SLUG]);
  });

  it("never overwrites a press page or translation edited in the admin", async () => {
    const edited = { ...press, title: "Presse (Admin)" };
    const enEdited = { pages: { [PRESS_SLUG]: { title: "Press (admin)" } } };
    const store = memoryStore({ pages: [...repoPages.filter((p) => p.slug !== PRESS_SLUG), edited], "i18n-en": enEdited });
    await runContentMigrations(store, [m]);
    expect((store.docs.get("content/pages") as CmsPage[]).find((p) => p.slug === PRESS_SLUG)?.title).toBe("Presse (Admin)");
    expect(store.docs.get("content/i18n-en")).toEqual(enEdited);
  });

  it("translation helper keeps the same object when nothing changes", () => {
    const stored = { pages: { [PRESS_SLUG]: { title: "x" } } };
    expect(addMissingPageTranslation(stored, repoEn, PRESS_SLUG)).toBe(stored);
    expect(addMissingPageTranslation(stored, {}, "fehlt")).toBe(stored);
  });
});

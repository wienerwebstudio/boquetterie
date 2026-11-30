import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: () => undefined }));
import fs from "node:fs";
import path from "node:path";
import type { Category, Product } from "@/types";
import { applyFilter, matchesCategory, search } from "@/lib/catalog";
import { addMissingTranslations, appendMissingFromRepo, CONTENT_MIGRATIONS, migrateDocument, runContentMigrations } from "@/lib/content-migrations";
import { resolveLines } from "@/lib/orders";
import { REQUEST_ONLY_CATEGORY } from "@/lib/request-only";
import { REQUEST_ONLY_INTRO } from "@/lib/content-updates-request-only";
import type { DocumentStore } from "@/lib/store";

const read = <T,>(name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${name}.json`), "utf8")) as T;
const products = read<Product[]>("products");
const categories = read<Category[]>("categories");
const partner = products.filter((p) => p.requestOnly);
const cat = (slug: string) => categories.find((c) => c.slug === slug)!;

describe("bouquets auf Bestellung", () => {
  it("17 partner bouquets: one size, price +20 % rounded up to ,90, own category, photo exists", () => {
    expect(partner).toHaveLength(17);
    for (const p of partner) {
      expect(p.category).toBe(REQUEST_ONLY_CATEGORY);
      expect(p.sizes).toHaveLength(1);
      expect(p.sameDayCapable).toBe(false);
      expect(p.sizes[0].price.toFixed(2)).toMatch(/\.90$/);
      expect(fs.existsSync(path.join(process.cwd(), "public", p.images[0].src))).toBe(true);
    }
    expect(partner.find((p) => p.slug === "sunshine-safari")?.sizes[0].price).toBe(144.9); // 120 € → 144 → 144,90
    expect(partner.find((p) => p.slug === "rose-amour")?.sizes[0].price).toBe(106.9); // 89 € → 106,80 → 106,90
  });

  it("in their own category and in „Alle Blumen“ – never in rule categories or price lists", () => {
    const sunshine = partner.find((p) => p.slug === "sunshine-safari")!;
    expect(matchesCategory(sunshine, cat(REQUEST_ONLY_CATEGORY))).toBe(true);
    expect(applyFilter(products, { category: "alle" }, categories).filter((p) => p.requestOnly)).toHaveLength(17);
    for (const slug of ["rosen", "unter-40", "pastell", "bunt"]) expect(matchesCategory(partner.find((p) => p.slug === "rose-harmonie")!, cat(slug))).toBe(false);
    expect(applyFilter(products, {}, categories).some((p) => p.requestOnly)).toBe(false);
    expect(applyFilter(products, { category: "rosen" }, categories).some((p) => p.requestOnly)).toBe(false);
    expect(applyFilter(products, { category: REQUEST_ONLY_CATEGORY }, categories)).toHaveLength(17);
  });

  it("search finds them, but after bouquets that can be ordered right away", () => {
    const r = search("rosen", products, [], categories, 60).products;
    const first = r.findIndex((p) => p.requestOnly);
    expect(first).toBeGreaterThan(0);
    expect(r.slice(first).every((p) => p.requestOnly)).toBe(true);
  });

  it("can never be bought from the cart", () => {
    const p = partner[0];
    const res = resolveLines([{ productId: p.id, sizeId: p.sizes[0].id, quantity: 1, extras: [] } as never], products, []);
    expect(res).toMatchObject({ ok: false });
  });
});

describe("migration 2026-11-30-request-only-bouquets", () => {
  it("adds missing products, the category and translations from the repository – nothing else", () => {
    const stored = [{ id: "p-a", slug: "a" }];
    const repo = [{ id: "p-a", slug: "a", name: "geändert" }, { id: "p-lart-x", requestOnly: true }, { id: "p-other" }];
    expect(appendMissingFromRepo(stored, repo, "id", (p) => p.requestOnly === true)).toEqual([{ id: "p-a", slug: "a" }, { id: "p-lart-x", requestOnly: true }]);
    const done = appendMissingFromRepo(stored, [{ id: "p-a" }], "id", () => true);
    expect(done).toBe(stored);
    const tr = { products: { "p-a": { name: "A" } }, categories: {} };
    const next = addMissingTranslations(tr, { products: { "p-lart-x": { name: "X" }, "p-b": { name: "B" } }, categories: { [REQUEST_ONLY_CATEGORY]: { name: "On request" } } }, (id) => id.startsWith("p-lart-"), [REQUEST_ONLY_CATEGORY]);
    expect(next).toEqual({ products: { "p-a": { name: "A" }, "p-lart-x": { name: "X" } }, categories: { [REQUEST_ONLY_CATEGORY]: { name: "On request" } } });
    expect(addMissingTranslations(next, { products: { "p-lart-x": { name: "Y" } } }, () => true, [])).toBe(next);
  });

  it("runs against a stored database", async () => {
    const docs = new Map<string, unknown>([["content/products", [{ id: "p-a" }]], ["content/categories", [{ slug: "alle" }]], ["data/content-migrations", CONTENT_MIGRATIONS.filter((m) => m.id !== "2026-11-30-request-only-bouquets").map((m) => m.id)]]);
    const store = { name: "postgres", get: async (k: string, n: string) => (docs.get(`${k}/${n}`) ?? null) as never, set: async (k: string, n: string, v: unknown) => { docs.set(`${k}/${n}`, v); } } as unknown as DocumentStore;
    const repo = { name: "json", get: async (_k: string, n: string) => (n === "products" ? products : n === "categories" ? categories : null) as never } as unknown as DocumentStore;
    await runContentMigrations(store, CONTENT_MIGRATIONS, repo);
    expect((docs.get("content/products") as Product[]).filter((p) => p.requestOnly)).toHaveLength(17);
    expect((docs.get("content/categories") as Category[]).map((c) => c.slug)).toEqual(["alle", REQUEST_ONLY_CATEGORY]);
  });
});

describe("migration 2026-11-30-request-only-no-partner", () => {
  it("replaces the partner wording of the category intro in every language – nothing about a partner remains", () => {
    const m = CONTENT_MIGRATIONS.find((x) => x.id === "2026-11-30-request-only-no-partner")!;
    expect(Object.keys(REQUEST_ONLY_INTRO)).toHaveLength(25);
    const stored = [{ slug: REQUEST_ONLY_CATEGORY, intro: REQUEST_ONLY_INTRO.de[0] }];
    expect(migrateDocument(m, "categories", stored)).toEqual([{ slug: REQUEST_ONLY_CATEGORY, intro: REQUEST_ONLY_INTRO.de[1] }]);
    const en = { categories: { [REQUEST_ONLY_CATEGORY]: { intro: REQUEST_ONLY_INTRO.en[0] } } };
    expect(migrateDocument(m, "i18n-en", en).categories[REQUEST_ONLY_CATEGORY].intro).toBe(REQUEST_ONLY_INTRO.en[1]);
    expect(REQUEST_ONLY_INTRO.de[1]).not.toMatch(/Partner/);
    expect(REQUEST_ONLY_INTRO.en[1]).not.toMatch(/partner/i);
  });
});

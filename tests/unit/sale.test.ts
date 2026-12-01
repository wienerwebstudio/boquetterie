import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: () => undefined }));
import fs from "node:fs";
import path from "node:path";
import type { Product } from "@/types";
import { cardSale, onSale, saleSummary } from "@/lib/sale";
import { CONTENT_MIGRATIONS } from "@/lib/content-migrations";
import { resolveLines } from "@/lib/orders";

const products = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "products.json"), "utf8")) as Product[];
const wreaths = products.filter((p) => p.id.startsWith("p-weihnachtskranz-"));

describe("sale prices", () => {
  it("a size is on sale while the compare-at price is higher and the last day has not passed", () => {
    const s = { price: 35, compareAtPrice: 49.99, saleEndsOn: "2026-12-31" };
    expect(onSale(s, "2026-12-01")).toBe(true);
    expect(onSale(s, "2026-12-31")).toBe(true);
    expect(onSale(s, "2027-01-01")).toBe(false);
    expect(onSale({ price: 35, compareAtPrice: 49.99 }, "2030-01-01")).toBe(true);
    expect(onSale({ price: 35, compareAtPrice: 30 }, "2026-12-01")).toBe(false);
    expect(onSale({ price: 35 }, "2026-12-01")).toBe(false);
  });

  it("the card uses the cheapest size", () => {
    const p = { sizes: [{ id: "m", label: "M", price: 50, compareAtPrice: 60 }, { id: "s", label: "S", price: 40 }] } as Product;
    expect(cardSale(p, "2026-12-01")).toBeNull();
  });

  it("three Christmas wreaths: 35 € instead of 49,99 € until 31.12.2026, photo exists", () => {
    expect(wreaths.map((p) => p.slug)).toEqual(["weihnachtskranz-weinrot", "weihnachtskranz-gold-rot", "weihnachtskranz-rot"]);
    for (const p of wreaths) {
      expect(p.sizes).toEqual([{ id: "m", label: "Standard", price: 35, compareAtPrice: 49.99, saleEndsOn: "2026-12-31" }]);
      expect(p.basePrice).toBe(35);
      expect(p.active && !p.requestOnly).toBe(true);
      expect(p.description).not.toMatch(/neu/i);
      expect(fs.existsSync(path.join(process.cwd(), "public", p.images[0].src))).toBe(true);
    }
  });

  it("homepage banner: lowest sale price, compare-at price, last day and category – gone after the sale", () => {
    const s = saleSummary(products, "2026-12-01");
    expect(s).toMatchObject({ price: 35, was: 49.99, endsOn: "2026-12-31", category: "advent" });
    expect(s?.products.map((p) => p.id)).toEqual(wreaths.map((p) => p.id));
    expect(saleSummary(products, "2027-01-01")).toBeNull();
    expect(saleSummary(products.map((p) => ({ ...p, active: !p.id.startsWith("p-weihnachtskranz-") && p.active })), "2026-12-01")).toBeNull();
  });

  it("orders are charged the sale price from the server-side catalog", () => {
    const r = resolveLines([{ productId: "p-weihnachtskranz-rot", sizeId: "m", quantity: 2, extras: [] }] as never, products, []);
    expect(r.ok && r.lines[0].line.unitPrice).toBe(35);
  });

  it("a migration brings the wreaths and their translations into the database", () => {
    expect(CONTENT_MIGRATIONS.some((m) => m.id === "2026-12-01-christmas-wreaths")).toBe(true);
  });
});

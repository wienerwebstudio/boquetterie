import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: () => undefined }));
import fs from "node:fs";
import path from "node:path";
import type { ConfiguratorConfig } from "@/types";
import {
  bouquetCode, bouquetPreviewUrl, canAdd, checkBouquet, configuratorIssues, configuratorLive, configuratorReady, CONFIGURATOR_PRODUCT_ID,
  describeBouquet, isBouquetPreview, MAX_DECO, parseBouquetCode, parseBouquetSelection, runningPrice, stemTotals,
} from "@/lib/configurator";
import { layoutBouquet, STAGE_ASPECT } from "@/lib/bouquet-layout";
import { parseOrderItems, resolveLines } from "@/lib/orders";
import { describeLines } from "@/lib/checkout-drafts";
import { mailImageUrl, orderConfirmation } from "@/lib/mail/templates";
import de from "@/i18n/messages/de";
import { loadMessages } from "@/i18n/messages";
import { LOCALES } from "@/i18n/config";

const read = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), file), "utf8")) as ConfiguratorConfig;
const repo = read("content/configurator.json");
/** Fixture: test prices (green 1.5, standard 2.5, rose 4, special 5, deko 3, paper 2, binding 6), switched on. */
const priced = read("tests/fixtures/content/configurator.json");

const sel = { paperId: "kraft", stems: { "rose-dunkelrot": 3, "rose-cremeweiss": 2, "nelke-rot": 2, "eukalyptus": 2 } };

describe("content/configurator.json", () => {
  it("ships switched off and without prices – it cannot go live by accident", () => {
    expect(repo.enabled).toBe(false);
    expect(repo.bindingFee).toBeNull();
    expect(repo.tiers.every((t) => t.price === null)).toBe(true);
    expect(repo.papers.every((p) => p.price === null)).toBe(true);
    expect(configuratorReady(repo)).toBe(false);
    expect(configuratorLive({ ...repo, enabled: true })).toBe(false);
    expect(configuratorIssues(repo).join(" ")).toMatch(/Preis pro Stiel fehlt/);
  });

  it("every flower and paper has its picture, a known group and tier; no pot plant, no kangaroo paw", () => {
    const exists = (src: string) => fs.existsSync(path.join(process.cwd(), "public", src));
    expect(repo.flowers).toHaveLength(54);
    expect(new Set(repo.flowers.map((f) => f.id)).size).toBe(54);
    for (const f of repo.flowers) {
      expect(exists(f.image), f.id).toBe(true);
      expect(f.image).toBe(`/images/konfigurator/${f.id}.webp`);
      expect(repo.groups.some((g) => g.id === f.group), f.id).toBe(true);
      expect(repo.tiers.some((t) => t.id === f.tier), f.id).toBe(true);
    }
    for (const p of repo.papers) { expect(exists(p.imageBack)).toBe(true); expect(exists(p.imageFront)).toBe(true); }
    expect(repo.flowers.some((f) => /bogenhanf|sansevieria|kaenguru/.test(f.id))).toBe(false);
  });

  it("the five AI-only variants stay switched off until the owners release them", () => {
    const off = repo.flowers.filter((f) => !f.active).map((f) => f.id).sort();
    expect(off).toEqual(["anthurie-rot", "gerbera-weiss", "inkalilie-orange", "levkoje-pink", "sprayrose-dunkelrot"]);
  });

  it("the German dictionary names every flower, group and paper", () => {
    for (const f of repo.flowers) expect((de.configurator.names as Record<string, string>)[f.id], f.id).toBe(f.name);
    for (const g of repo.groups) expect((de.configurator.groups as Record<string, string>)[g.id], g.id).toBe(g.name);
    for (const p of repo.papers) expect((de.configurator.papers as Record<string, string>)[p.id], p.id).toBe(p.name);
  });

  it("the fixture only differs in prices and the switch", () => {
    const strip = (c: ConfiguratorConfig) => ({ ...c, enabled: false, bindingFee: null, tiers: c.tiers.map((t) => ({ ...t, price: null })), papers: c.papers.map((p) => ({ ...p, price: null })) });
    expect(strip(priced)).toEqual(strip(repo));
    expect(configuratorLive(priced)).toBe(true);
  });
});

describe("price and rules", () => {
  it("stems × tier price + paper + binding", () => {
    const r = checkBouquet(priced, sel);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // 5 roses × 4 + 2 carnations × 2.5 + 2 eucalyptus × 1.5 + paper 2 + binding 6
    expect(r.total).toBe(36);
    expect(r.stemCount).toBe(9);
    expect(r.bouquet.stems.map((s) => `${s.quantity}x${s.id}@${s.unitPrice}`)).toEqual(["3xrose-dunkelrot@4", "2xrose-cremeweiss@4", "2xnelke-rot@2.5", "2xeukalyptus@1.5"]);
    expect(runningPrice(priced, sel)).toBe(36);
    expect(describeBouquet(r.bouquet)).toBe("3 × Rose Dunkelrot\n2 × Rose Cremeweiß\n2 × Nelke Rot\n2 × Eukalyptus\nPapier: Kraft");
    expect(describeBouquet(r.bouquet, { paperLabel: "Paper", names: { "rose-dunkelrot": "Dark red rose" } })).toMatch(/^3 × Dark red rose\n2 × Rose Cremeweiß[\s\S]*Paper: Kraft$/);
  });

  it("minimum and maximum, greenery optional in the count, deco never counts", () => {
    expect(checkBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 6 } })).toEqual({ ok: false, code: "min" });
    expect(checkBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 40, "rose-pink": 1 } })).toEqual({ ok: false, code: "max" });
    // 6 roses + 1 eucalyptus: 7 when green counts, 6 when it does not.
    const six = { paperId: "kraft", stems: { "rose-dunkelrot": 6, eukalyptus: 1 } };
    expect(checkBouquet(priced, six).ok).toBe(true);
    expect(checkBouquet({ ...priced, greenCounts: false }, six)).toEqual({ ok: false, code: "min" });
    // Deco does not help to reach the minimum and is capped.
    expect(stemTotals(priced, { "rose-dunkelrot": 6, "herzstecker-rot": 2 })).toEqual({ counted: 6, green: 0, deco: 2, total: 8 });
    expect(checkBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 7, "herzstecker-rot": MAX_DECO + 1 } })).toEqual({ ok: false, code: "max" });
    const heart = priced.flowers.find((f) => f.id === "herzstecker-rot")!;
    expect(canAdd(priced, { "herzstecker-rot": MAX_DECO }, heart)).toBe(false);
    const rose = priced.flowers.find((f) => f.id === "rose-dunkelrot")!;
    expect(canAdd(priced, { "rose-dunkelrot": 39 }, rose)).toBe(true);
    expect(canAdd(priced, { "rose-dunkelrot": 40 }, rose)).toBe(false);
  });

  it("rejects unknown and switched-off flowers, unknown paper and missing prices", () => {
    expect(checkBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 7, tulpe: 1 } })).toEqual({ ok: false, code: "unknown" });
    expect(checkBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 7, "gerbera-weiss": 1 } })).toEqual({ ok: false, code: "unknown" });
    expect(checkBouquet(priced, { paperId: "gold", stems: { "rose-dunkelrot": 7 } })).toEqual({ ok: false, code: "paper" });
    expect(checkBouquet(repo, { paperId: "kraft", stems: { "rose-dunkelrot": 7 } })).toEqual({ ok: false, code: "price" });
    expect(runningPrice(repo, sel)).toBeNull();
  });
});

describe("code and preview", () => {
  it("the code is canonical and round-trips", () => {
    const code = bouquetCode({ paperId: "kraft", stems: { "rose-dunkelrot": 3, eukalyptus: 2 } });
    expect(code).toBe("kraft_eukalyptus.2_rose-dunkelrot.3");
    expect(bouquetCode({ paperId: "kraft", stems: { eukalyptus: 2, "rose-dunkelrot": 3 } })).toBe(code);
    expect(parseBouquetCode(code)).toEqual({ paperId: "kraft", stems: { eukalyptus: 2, "rose-dunkelrot": 3 } });
    expect(bouquetPreviewUrl(sel)).toBe("/api/configurator/preview/kraft_eukalyptus.2_nelke-rot.2_rose-cremeweiss.2_rose-dunkelrot.3");
    expect(isBouquetPreview(bouquetPreviewUrl(sel))).toBe(true);
    expect(isBouquetPreview("/images/products/x.jpg")).toBe(false);
  });

  it("refuses malformed codes", () => {
    for (const bad of ["", "kraft_rose.0", "kraft_rose.41", "kraft_rose", "kraft_../x.1", "KRAFT_rose.1", "kraft_rose.1_rose.2", "kraft_rose.1.5", `kraft_${"a.40_".repeat(3)}b.1`]) {
      expect(parseBouquetCode(bad), bad).toBeNull();
    }
    expect(parseBouquetSelection({ paperId: "kraft", stems: { rose: 2 } })).toEqual({ paperId: "kraft", stems: { rose: 2 } });
    for (const bad of [null, {}, { paperId: "kraft" }, { paperId: "kraft", stems: {} }, { paperId: "kraft", stems: { rose: 1.5 } }, { paperId: "kraft", stems: { rose: "2" } }, { paperId: "kraft", stems: { "<script>": 1 } }, { paperId: "k raft", stems: { rose: 1 } }]) {
      expect(parseBouquetSelection(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it("mails link the rendered picture directly, not through the image optimizer", () => {
    expect(mailImageUrl("https://blumora.at", "/api/configurator/preview/kraft_rose-pink.7")).toBe("https://blumora.at/api/configurator/preview/kraft_rose-pink.7");
    expect(mailImageUrl("https://blumora.at", "/images/x.jpg")).toContain("/_next/image?url=");
  });
});

describe("picture layout", () => {
  it("is deterministic: same selection, same layers – whatever the order of the keys", () => {
    const a = layoutBouquet(priced, sel);
    const b = layoutBouquet(priced, { paperId: "kraft", stems: Object.fromEntries(Object.entries(sel.stems).reverse()) });
    expect(b).toEqual(a);
    expect(layoutBouquet(priced, sel)).toEqual(a);
  });

  it("paper behind, one layer per stem, paper in front; greenery at the back and outside, deco in front", () => {
    const layers = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 5, eukalyptus: 2, "herzstecker-rot": 1 } });
    expect(layers[0].kind).toBe("paper-back");
    expect(layers.at(-1)!.kind).toBe("paper-front");
    const stems = layers.filter((l) => l.kind === "stem");
    expect(stems).toHaveLength(8);
    expect(new Set(stems.map((l) => l.key)).size).toBe(8);
    expect(stems.slice(0, 2).every((l) => l.key.startsWith("eukalyptus#"))).toBe(true);
    expect(stems.at(-1)!.key).toBe("herzstecker-rot#0");
    const roses = stems.filter((l) => l.key.startsWith("rose-"));
    const maxRose = Math.max(...roses.map((l) => Math.abs(l.angle)));
    expect(stems.filter((l) => l.key.startsWith("eukalyptus#")).every((l) => Math.abs(l.angle) > maxRose)).toBe(true);
    // Every stem ends at the tip of the paper cone.
    for (const l of stems) {
      expect(l.x + l.w / 2).toBeCloseTo(0.5, 3);
      expect(l.y + l.h).toBeCloseTo(STAGE_ASPECT * 0.985, 3);
      expect(Math.abs(l.angle)).toBeLessThanOrEqual(45);
    }
  });

  it("adding a stem keeps the keys of the others (they move, they are not redrawn)", () => {
    const before = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 3 } }).map((l) => l.key);
    const after = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 4 } }).map((l) => l.key);
    expect(after).toEqual(expect.arrayContaining(before));
    expect(after).toHaveLength(before.length + 1);
  });

  it("an empty selection shows just the paper; unknown ids are ignored", () => {
    expect(layoutBouquet(priced, { paperId: "kraft", stems: {} }).map((l) => l.kind)).toEqual(["paper-back", "paper-front"]);
    expect(layoutBouquet(priced, { paperId: "kraft", stems: { tulpe: 3 } })).toHaveLength(2);
  });
});

describe("order", () => {
  const item = { productId: CONFIGURATOR_PRODUCT_ID, sizeId: "m" as const, quantity: 1, bouquet: sel, extras: [] };

  it("the payload carries the composition; a bouquet under another product id is refused", () => {
    const parsed = parseOrderItems([item], { greetingMaxChars: 250 });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.items[0].bouquet).toEqual(sel);
    expect(parseOrderItems([{ ...item, productId: "p-rosalie" }], { greetingMaxChars: 250 }).ok).toBe(false);
    expect(parseOrderItems([{ ...item, bouquet: undefined }], { greetingMaxChars: 250 }).ok).toBe(false);
    expect(parseOrderItems([{ ...item, bouquet: { paperId: "kraft", stems: { rose: 99 } } }], { greetingMaxChars: 250 }).ok).toBe(false);
  });

  it("the server prices the line itself: a custom line with composition, picture and no florist budget", () => {
    const r = resolveLines([{ ...item, quantity: 2, floristNote: "rund gebunden" }], [], [], { config: priced });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const { line, cartItem, product } = r.lines[0];
    expect(line).toMatchObject({
      productId: "configurator", productName: "Strauß selbst gebunden", custom: true, quantity: 2, unitPrice: 36, stems: 9, sizeLabel: "9 Stiele",
      image: "/api/configurator/preview/kraft_eukalyptus.2_nelke-rot.2_rose-cremeweiss.2_rose-dunkelrot.3", floristNote: "rund gebunden",
    });
    expect(line.description).toContain("3 × Rose Dunkelrot");
    expect(line.description).toContain("Papier: Kraft");
    expect(line.bouquet).toMatchObject({ paperName: "Kraft", paperPrice: 2, bindingFee: 6 });
    expect(line.floristBudget).toBeUndefined();
    expect(cartItem.snapshot.unitPrice).toBe(36);
    expect(product).toEqual({ sameDayCapable: false, deliverable: true });
  });

  it("not orderable while switched off or without prices – except for the admin preview with complete prices", () => {
    const off = { ...priced, enabled: false };
    expect(resolveLines([item], [], [], null).ok).toBe(false);
    expect(resolveLines([item], [], []).ok).toBe(false);
    expect(resolveLines([item], [], [], { config: off }).ok).toBe(false);
    expect(resolveLines([item], [], [], { config: off, preview: true }).ok).toBe(true);
    expect(resolveLines([item], [], [], { config: { ...repo, enabled: true }, preview: true }).ok).toBe(false);
    const few = resolveLines([{ ...item, bouquet: { paperId: "kraft", stems: { "rose-dunkelrot": 2 } } }], [], [], { config: priced });
    expect(few).toEqual({ ok: false, message: expect.stringContaining("zu wenige Stiele") });
  });

  it("an abandoned checkout lists the bouquet by name", () => {
    expect(describeLines([item], [], []).lines[0]).toMatchObject({ name: "Strauß selbst gebunden", sizeLabel: "9 Stiele", quantity: 1 });
  });

  it("the customer mail lists the composition – translated for other languages, as stored in German", async () => {
    const r = resolveLines([item], [], [], { config: priced });
    if (!r.ok) throw new Error("line");
    const order = {
      id: "BQ-TEST01", token: "t", createdAt: "2026-12-04T10:00:00.000Z", status: "paid", history: [],
      recipient: { firstName: "A", lastName: "B", street: "Teststraße", houseNumber: "1", zip: "1160", city: "Wien", country: "AT", phone: "+43 1 000" },
      delivery: { date: "2026-12-08", zoneId: "z1", zoneName: "Wien", fee: 0 },
      customer: { firstName: "A", lastName: "B", email: "a@example.com", phone: "+43 1 000" },
      lines: [r.lines[0].line], totals: { subtotal: 36, extras: 0, delivery: 0, discount: 0, total: 36 },
      payment: { method: "card", status: "paid", provider: "mock" },
    } as unknown as Parameters<typeof orderConfirmation>[0]["order"];
    const brand = { name: "Blumora", siteUrl: "https://blumora.at" };
    const german = orderConfirmation({ order, brand, trackingUrl: "https://blumora.at/x" });
    expect(german.html).toContain("Strauß selbst gebunden");
    expect(german.html).toContain("3 × Rose Dunkelrot");
    expect(german.html).toContain("https://blumora.at/api/configurator/preview/kraft_");
    const en = await loadMessages("en");
    const english = orderConfirmation({ order, brand, trackingUrl: "https://blumora.at/x", locale: "en", m: en.mail, bouquet: { name: en.configurator.cart.name, paper: en.configurator.paper.group, names: en.configurator.names } });
    expect(english.html).toContain(en.configurator.cart.name);
    expect(english.html).toContain(`3 × ${(en.configurator.names as Record<string, string>)["rose-dunkelrot"]}`);
  });
});

describe("translations", () => {
  it("every language names every flower, group and paper and keeps the placeholders", async () => {
    const placeholders = (s: string) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(",");
    const flat = (o: unknown, prefix = ""): [string, string][] =>
      Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === "string" ? [[`${prefix}${k}`, v] as [string, string]] : flat(v, `${prefix}${k}.`)));
    const german = new Map(flat(de.configurator));
    for (const locale of LOCALES) {
      if (locale === "de") continue;
      const own = (await import(`@/i18n/messages/${locale}/index.ts`)).default.configurator as unknown;
      expect(own, `${locale}: configurator namespace`).toBeTruthy();
      const mine = new Map(flat(own));
      for (const [key, text] of german) {
        // Plural objects may add forms; every German key must exist.
        expect(mine.has(key), `${locale}: ${key}`).toBe(true);
        expect((mine.get(key) ?? "").trim().length, `${locale}: ${key} empty`).toBeGreaterThan(0);
        expect(placeholders(mine.get(key) ?? ""), `${locale}: ${key}`).toBe(placeholders(text));
      }
    }
  });
});

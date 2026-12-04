import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: () => undefined }));
import fs from "node:fs";
import path from "node:path";
import type { ConfiguratorConfig } from "@/types";
import {
  bouquetCode, bouquetOrder, bouquetPreviewUrl, canAdd, checkBouquet, configuratorIssues, configuratorLive, configuratorReady, CONFIGURATOR_PRODUCT_ID,
  bouquetSpots, defaultOrder, describeBouquet, isBouquetPreview, MAX_DECO, parseBouquetCode, parseBouquetSelection, runningPrice, spotOffset, spotStep, stemTotals,
} from "@/lib/configurator";
import { domeSlots, FLOOR, layoutBouquet, leavesBouquet, nearestBloom, PAPER_BASE, paperColor, paperImageUrl, SCENE, spotAt, STAGE_ASPECT, STATIC_PAPER_COLORS } from "@/lib/bouquet-layout";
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
    expect(repo.flowers.some((f) => /bogenhanf|sansevieria|kaenguru/.test(f.id))).toBe(false);
    // No picture without a flower behind it.
    const files = fs.readdirSync(path.join(process.cwd(), "public/images/konfigurator")).filter((f) => f.endsWith(".webp")).sort();
    expect(files).toEqual(repo.flowers.map((f) => `${f.id}.webp`).sort());
  });

  it("every paper colour of the repository has its pre-rendered wrapping (back and front)", () => {
    const dir = path.join(process.cwd(), "public");
    for (const layer of ["back", "front"] as const) expect(fs.existsSync(path.join(dir, PAPER_BASE[layer]))).toBe(true);
    expect([...STATIC_PAPER_COLORS].sort()).toEqual(repo.papers.map((p) => p.color.slice(1)).sort());
    for (const p of repo.papers) {
      for (const layer of ["back", "front"] as const) {
        const url = paperImageUrl(p.color, layer);
        expect(url).toBe(`/images/konfigurator/papier/${p.color.slice(1)}-${layer === "back" ? "hinten" : "vorne"}.webp`);
        expect(fs.existsSync(path.join(dir, url)), url).toBe(true);
      }
    }
    // A colour added in the admin is rendered on demand; nonsense falls back to kraft.
    expect(paperImageUrl("#D4AF37", "front")).toBe("/api/configurator/paper/d4af37/front");
    expect(paperColor(`"/><script>`)).toBe("#c59a6b");
    expect(paperImageUrl("gold", "back")).toBe("/images/konfigurator/papier/c59a6b-hinten.webp");
  });

  it("offers the paper colours of the shop, each a valid hex colour", () => {
    expect(repo.papers.map((p) => p.id)).toEqual(["rosa", "weiss", "pink", "lila", "weinrot", "schwarz", "gruen", "blau", "kraft"]);
    for (const p of repo.papers) { expect(p.color, p.id).toMatch(/^#[0-9a-f]{6}$/); expect(p.active).toBe(true); }
    expect(new Set(repo.papers.map((p) => p.color)).size).toBe(repo.papers.length);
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

describe("pictures from above", () => {
  it("roses, carnations and lisianthus are marked; the room photo is there", () => {
    const top = repo.flowers.filter((f) => f.topView).map((f) => f.id);
    expect(top).toHaveLength(11);
    expect(top.every((id) => /^(rose|nelke|lisianthus)-/.test(id))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), "public", SCENE.src))).toBe(true);
    // The sideboard of the enlarged room reaches the line the bouquet stands on, and the room covers the stage.
    const top0 = FLOOR - SCENE.foot * SCENE.zoom * STAGE_ASPECT;
    expect(top0).toBeLessThanOrEqual(0);
    expect(top0 + SCENE.zoom * STAGE_ASPECT).toBeGreaterThanOrEqual(STAGE_ASPECT);
  });

  it("a stored document learns the mark from the repository – nothing else changes", async () => {
    const { configuratorTopViewFromRepo, CONTENT_MIGRATIONS } = await import("@/lib/content-migrations");
    expect(CONTENT_MIGRATIONS.some((m) => m.id === "2026-12-04-configurator-top-view")).toBe(true);
    const stored = { ...repo, enabled: true, bindingFee: 5, flowers: repo.flowers.map((f) => ({ ...f, topView: undefined, name: `${f.name}!` })) };
    const out = configuratorTopViewFromRepo(stored, repo) as ConfiguratorConfig;
    expect(out.flowers.filter((f) => f.topView).map((f) => f.id)).toEqual(repo.flowers.filter((f) => f.topView).map((f) => f.id));
    expect(out.flowers.every((f) => f.name.endsWith("!"))).toBe(true);
    expect(out.bindingFee).toBe(5);
    expect(configuratorTopViewFromRepo(out, repo)).toBe(out);
    expect(configuratorTopViewFromRepo(repo, repo)).toBe(repo);
  });

  it("a bloom seen from above is turned its own way and keeps that turn when others are added", () => {
    const one = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 9 } }).items;
    const rots = one.map((i) => i.rot);
    expect(new Set(rots).size).toBeGreaterThan(6);
    expect(rots.every((r) => Math.abs(r) <= 75)).toBe(true);
    const more = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 12 } }).items;
    for (const i of one) expect(more.find((m) => m.key === i.key)!.rot, i.key).toBe(i.rot);
    // A side view (gerbera) only leans outwards a little.
    const side = layoutBouquet(priced, { paperId: "kraft", stems: { "gerbera-rot": 9 } }).items;
    expect(side.every((i) => Math.abs(i.rot) <= 16)).toBe(true);
  });
});

describe("migration: papers become colours", () => {
  it("a stored first-version document gets the repository's papers and keeps an entered price", async () => {
    const { configuratorPapersFromRepo, CONTENT_MIGRATIONS } = await import("@/lib/content-migrations");
    expect(CONTENT_MIGRATIONS.some((m) => m.id === "2026-12-04-configurator-paper-colours")).toBe(true);
    const old = { ...repo, enabled: true, bindingFee: 5, papers: [{ id: "kraft", name: "Kraft", swatch: "#c59a6b", imageBack: "/x.webp", imageFront: "/y.webp", price: 2.5, active: true }] };
    const out = configuratorPapersFromRepo(old, repo) as ConfiguratorConfig;
    expect(out.papers.map((p) => p.id)).toEqual(repo.papers.map((p) => p.id));
    expect(out.papers.every((p) => p.price === 2.5 && /^#[0-9a-f]{6}$/.test(p.color))).toBe(true);
    expect(out.enabled).toBe(true);
    expect(out.bindingFee).toBe(5);
    expect(out.flowers).toBe(old.flowers);
    // Already colours (also the repository's own document): untouched.
    expect(configuratorPapersFromRepo(out, repo)).toBe(out);
    expect(configuratorPapersFromRepo(repo, repo)).toBe(repo);
    // No price entered yet: stays open.
    const blank = configuratorPapersFromRepo({ ...old, papers: [{ id: "kraft", name: "Kraft", price: null, active: true }] }, repo) as ConfiguratorConfig;
    expect(blank.papers.every((p) => p.price === null)).toBe(true);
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

  it("an arrangement travels in the code: one character per place", () => {
    const arranged = { paperId: "rosa", stems: { "rose-pink": 2, "rose-dunkelrot": 1, eukalyptus: 1 }, order: ["rose-pink", "rose-dunkelrot", "rose-pink"] };
    // sorted stems: eukalyptus(0), rose-dunkelrot(1), rose-pink(2)
    expect(bouquetCode(arranged)).toBe("rosa_eukalyptus.1_rose-dunkelrot.1_rose-pink.2~212");
    expect(parseBouquetCode("rosa_eukalyptus.1_rose-dunkelrot.1_rose-pink.2~212")).toEqual(arranged);
    for (const bad of ["rosa_rose-pink.2~", "rosa_rose-pink.2~05", "rosa_rose-pink.2~0~0", "rosa_rose-pink.2~!!"]) expect(parseBouquetCode(bad), bad).toBeNull();
  });

  it("places chosen by hand travel in the code: four characters per moved stem", () => {
    const stems = { "rose-pink": 2, eukalyptus: 2, "schleierkraut-weiss": 1 };
    // sorted stems: eukalyptus(0), rose-pink(1), schleierkraut-weiss(2)
    const moved = { paperId: "rosa", stems, spots: { "schleierkraut-weiss#0": [5, 61] as [number, number], "eukalyptus#1": [30, 0] as [number, number] } };
    expect(bouquetCode(moved)).toBe("rosa_eukalyptus.2_rose-pink.2_schleierkraut-weiss.1~~01u0205Z");
    expect(parseBouquetCode(bouquetCode(moved))).toEqual({ paperId: "rosa", stems, spots: { "eukalyptus#1": [30, 0], "schleierkraut-weiss#0": [5, 61] } });
    const both = { ...moved, order: ["rose-pink", "rose-pink"] };
    expect(bouquetCode(both)).toBe("rosa_eukalyptus.2_rose-pink.2_schleierkraut-weiss.1~11~01u0205Z");
    expect(parseBouquetCode(bouquetCode(both))).toEqual({ ...both, spots: { "eukalyptus#1": [30, 0], "schleierkraut-weiss#0": [5, 61] } });
    // Entries for stems that are not there are left out of the code.
    expect(bouquetCode({ paperId: "rosa", stems, spots: { "eukalyptus#2": [1, 1], "tulpe#0": [1, 1], "eukalyptus#0": [62, 1] } })).toBe("rosa_eukalyptus.2_rose-pink.2_schleierkraut-weiss.1");
    for (const bad of ["rosa_eukalyptus.2~~", "rosa_eukalyptus.2~~01u", "rosa_eukalyptus.2~~02u0", "rosa_eukalyptus.2~~10u0", "rosa_eukalyptus.2~~01u001u0", "rosa_eukalyptus.2~~01!0", "rosa_eukalyptus.2~~01u0~x"]) {
      expect(parseBouquetCode(bad), bad).toBeNull();
    }
    // Steps are symmetric around the middle and round-trip.
    expect(spotOffset(0)).toBeCloseTo(-spotOffset(61));
    for (const step of [0, 17, 30, 31, 61]) expect(spotStep(spotOffset(step))).toBe(step);
    expect(spotStep(99)).toBe(61);
    expect(spotStep(-99)).toBe(0);
  });

  it("a payload may carry places – only for stems of the bouquet, never for blooms of the dome in the picture", () => {
    const stems = { "rose-pink": 2, eukalyptus: 2 };
    const spots = { "eukalyptus#1": [10, 20] };
    expect(parseBouquetSelection({ paperId: "rosa", stems, spots })).toEqual({ paperId: "rosa", stems, spots });
    expect(parseBouquetSelection({ paperId: "rosa", stems, spots: {} })).toEqual({ paperId: "rosa", stems });
    for (const bad of [{ "eukalyptus#2": [1, 1] }, { "tulpe#0": [1, 1] }, { "eukalyptus#0": [1, 62] }, { "eukalyptus#0": [1.5, 2] }, { "eukalyptus#0": [1] }, { "eukalyptus#00": [1, 1] }, { eukalyptus: [1, 1] }, [], "x"]) {
      expect(parseBouquetSelection({ paperId: "rosa", stems, spots: bad }), JSON.stringify(bad)).toBeNull();
    }
    // With the configuration, a place for a bloom of the dome is ignored (blooms change places instead).
    expect(bouquetSpots({ paperId: "rosa", stems, spots: { "rose-pink#0": [1, 1], "eukalyptus#0": [2, 3] } }, priced)).toEqual({ "eukalyptus#0": [2, 3] });
  });

  it("the customer's arrangement counts only when it lists exactly the focal stems", () => {
    const stems = { "rose-pink": 2, "rose-dunkelrot": 1, eukalyptus: 2 };
    expect(defaultOrder(priced, stems)).toEqual(["rose-dunkelrot", "rose-pink", "rose-pink"]);
    const mine = ["rose-pink", "rose-pink", "rose-dunkelrot"];
    expect(bouquetOrder(priced, { paperId: "rosa", stems, order: mine })).toEqual(mine);
    // too short, a flower too often, greenery in it → the default arrangement
    for (const order of [["rose-pink"], ["rose-pink", "rose-pink", "rose-pink"], ["rose-pink", "rose-dunkelrot", "eukalyptus"]]) {
      expect(bouquetOrder(priced, { paperId: "rosa", stems, order })).toEqual(defaultOrder(priced, stems));
    }
    expect(parseBouquetSelection({ paperId: "rosa", stems, order: mine })).toEqual({ paperId: "rosa", stems, order: mine });
    expect(parseBouquetSelection({ paperId: "rosa", stems, order: ["tulpe"] })).toBeNull();
    expect(parseBouquetSelection({ paperId: "rosa", stems, order: "rose-pink" })).toBeNull();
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

describe("picture", () => {
  /** Blooms lie fully on the stage; greenery and sprigs may reach a little beyond its edge (the stage clips them). */
  const expectOnStage = (i: ReturnType<typeof layoutBouquet>["items"][number]) => {
    const slack = i.role === "focal" ? 0 : 0.12;
    expect(i.x - i.size / 2, i.key).toBeGreaterThanOrEqual(-slack);
    expect(i.x + i.size / 2, i.key).toBeLessThanOrEqual(1 + slack);
    expect(i.y - i.size / 2, i.key).toBeGreaterThanOrEqual(-slack);
    expect(i.y + i.size / 2, i.key).toBeLessThanOrEqual(STAGE_ASPECT);
  };
  const keys = (sel: Parameters<typeof layoutBouquet>[1]) => layoutBouquet(priced, sel).items.map((i) => i.key);

  it("is deterministic: same selection, same picture – whatever the order of the keys", () => {
    const a = layoutBouquet(priced, sel);
    const b = layoutBouquet(priced, { paperId: "kraft", stems: Object.fromEntries(Object.entries(sel.stems).reverse()) });
    expect(b).toEqual(a);
    expect(layoutBouquet(priced, sel)).toEqual(a);
  });

  it("a dome of blooms: every focal stem has a place, greenery behind, fillers and deco in front", () => {
    const { items } = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 5, eukalyptus: 2, "schleierkraut-weiss": 1, "herzstecker-rot": 1 } });
    expect(items).toHaveLength(9);
    expect(new Set(items.map((i) => i.key)).size).toBe(9);
    expect(items.slice(0, 2).every((i) => i.role === "green")).toBe(true);
    expect(items.at(-1)!.role).toBe("deco");
    expect(items.at(-2)!.role).toBe("filler");
    const blooms = items.filter((i) => i.role === "focal");
    expect(blooms.map((i) => i.slot).sort()).toEqual([0, 1, 2, 3, 4]);
    // Painted from the top down, so each bloom covers the stem end of the one above it.
    expect(blooms.map((i) => i.y)).toEqual([...blooms.map((i) => i.y)].sort((x, y) => x - y));
    for (const i of items) expectOnStage(i);
  });

  it("a flower moved by hand stays where it was put; the others keep their places", () => {
    const stems = { "rose-dunkelrot": 7, eukalyptus: 2, "schleierkraut-weiss": 2, "herzstecker-rot": 1 };
    const before = layoutBouquet(priced, { paperId: "kraft", stems });
    const item = before.items.find((i) => i.key === "schleierkraut-weiss#1")!;
    // Dropped a little left of and above the middle of the dome.
    const drop = { x: before.hand.x - before.hand.unit * 0.5, y: before.hand.y - before.hand.unit * 0.4 };
    const spot = spotAt(before, drop);
    const after = layoutBouquet(priced, { paperId: "kraft", stems, spots: { [item.key]: spot } });
    const moved = after.items.find((i) => i.key === item.key)!;
    expect(Math.abs(moved.x - drop.x)).toBeLessThan(before.hand.unit * 0.03);
    expect(Math.abs(moved.y - drop.y)).toBeLessThan(before.hand.unit * 0.03);
    expect(moved.size).toBe(item.size);
    for (const i of before.items) if (i.key !== item.key) expect(after.items.find((a) => a.key === i.key), i.key).toEqual(i);
    expect(after.items.map((i) => i.key)).toEqual(before.items.map((i) => i.key));
    // Greenery turns with its place: it always points away from the middle.
    const green = layoutBouquet(priced, { paperId: "kraft", stems, spots: { "eukalyptus#0": spotAt(before, { x: before.hand.x + before.hand.unit, y: before.hand.y }) } }).items.find((i) => i.key === "eukalyptus#0")!;
    expect(Math.abs(green.rot - 90)).toBeLessThan(3); // to the right of the middle (places are stored in steps)
    // A place far outside is pulled back to the rim of the bouquet; the drop itself would take the flower out.
    const far = { x: before.hand.x + 0.6, y: before.hand.y };
    expect(leavesBouquet(before, far)).toBe(true);
    expect(leavesBouquet(before, drop)).toBe(false);
    const pulled = layoutBouquet(priced, { paperId: "kraft", stems, spots: { [item.key]: spotAt(before, far) } }).items.find((i) => i.key === item.key)!;
    expect(pulled.x - before.hand.x).toBeLessThan(before.hand.unit * 1.25);
    // The bouquet grows: the moved flower keeps its place relative to the dome.
    const grown = layoutBouquet(priced, { paperId: "kraft", stems: { ...stems, "rose-dunkelrot": 20 }, spots: { [item.key]: spot } });
    const g = grown.items.find((i) => i.key === item.key)!;
    expect((g.x - grown.hand.x) / grown.hand.unit).toBeCloseTo((moved.x - after.hand.x) / after.hand.unit, 3);
  });

  it("a dropped bloom finds the nearest place; the picture has room, shadow and shade", () => {
    const pic = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 9, eukalyptus: 1 } });
    for (const bloom of pic.items.filter((i) => i.slot !== undefined)) expect(nearestBloom(pic, { x: bloom.x + 0.004, y: bloom.y - 0.004 })!.slot).toBe(bloom.slot);
    expect(nearestBloom(layoutBouquet(priced, { paperId: "kraft", stems: { eukalyptus: 1 } }), { x: 0.5, y: 0.5 })).toBeNull();
    // The wrapping stands on the line of the sideboard, its shadow under the foot.
    expect(pic.paper.y + pic.paper.h).toBeCloseTo(FLOOR, 3);
    expect(Math.abs(pic.shadow.y - FLOOR)).toBeLessThan(0.03);
    expect(pic.shade!.r).toBeGreaterThan(pic.foliage!.r);
    const empty = layoutBouquet(priced, { paperId: "kraft", stems: {} });
    expect(empty.shade).toBeNull();
    expect(empty.foliage).toBeNull();
    expect(empty.hand.reach).toBeGreaterThan(0.3);
  });

  it("the largest bouquet still fits the stage and the blooms shrink as it grows", () => {
    const small = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 7 } }).items;
    const big = layoutBouquet(priced, { paperId: "kraft", stems: { "rose-dunkelrot": 40, eukalyptus: 6, "schleierkraut-weiss": 6, "herzstecker-rot": 5 } }).items;
    expect(big[10].size).toBeLessThan(small[0].size);
    for (const i of big) expectOnStage(i);
    // The wrapping grows a little with the bouquet and always stands on the stage.
    const paperOf = (n: number) => layoutBouquet(priced, { paperId: "kraft", stems: n ? { "rose-dunkelrot": n } : {} }).paper;
    expect(paperOf(40).w).toBeGreaterThan(paperOf(3).w);
    for (const n of [0, 7, 40]) {
      const p = paperOf(n);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y + p.h).toBeLessThanOrEqual(STAGE_ASPECT);
    }
  });

  it("places are symmetric for small bouquets and centred for every count", () => {
    expect(domeSlots(0)).toEqual([]);
    expect(domeSlots(1)).toEqual([{ x: 0, y: 0 }]);
    expect(domeSlots(7)[0]).toEqual({ x: 0, y: 0 });
    for (const n of [2, 3, 5, 7, 8, 13, 19, 40]) {
      const pts = domeSlots(n);
      expect(pts).toHaveLength(n);
      expect(Math.abs(pts.reduce((sum, p) => sum + p.x, 0) / n), `${n} x`).toBeLessThan(1e-6);
      expect(Math.abs(pts.reduce((sum, p) => sum + p.y, 0) / n), `${n} y`).toBeLessThan(1e-6);
    }
  });

  it("the customer's arrangement decides which bloom sits where", () => {
    const stems = { "rose-pink": 2, "rose-dunkelrot": 1 };
    const at = (order: string[]) => Object.fromEntries(layoutBouquet(priced, { paperId: "rosa", stems, order }).items.map((i) => [i.slot, i.flowerId]));
    expect(at(["rose-dunkelrot", "rose-pink", "rose-pink"])).toEqual({ 0: "rose-dunkelrot", 1: "rose-pink", 2: "rose-pink" });
    expect(at(["rose-pink", "rose-pink", "rose-dunkelrot"])).toEqual({ 0: "rose-pink", 1: "rose-pink", 2: "rose-dunkelrot" });
  });

  it("adding a stem keeps the keys of the others (they move, they are not redrawn)", () => {
    const before = keys({ paperId: "kraft", stems: { "rose-dunkelrot": 3 } });
    const after = keys({ paperId: "kraft", stems: { "rose-dunkelrot": 4 } });
    expect(after).toEqual(expect.arrayContaining(before));
    expect(after).toHaveLength(before.length + 1);
    expect(after).toContain("rose-dunkelrot#3");
  });

  it("the wrapping takes the paper's colour; an empty selection shows just the paper", () => {
    const empty = layoutBouquet(priced, { paperId: "schwarz", stems: {} });
    expect(empty.items).toEqual([]);
    expect(empty.foliage).toBeNull();
    expect(empty.paper.color).toBe("#1f1f22");
    expect(layoutBouquet(priced, { paperId: "kraft", stems: { tulpe: 3 } }).items).toEqual([]);
    expect(layoutBouquet(priced, { paperId: "rosa", stems: {} }).paper.color).toBe("#f2b8c6");
    // Leaves behind the blooms, inside the opening of the paper.
    const full = layoutBouquet(priced, { paperId: "rosa", stems: { "rose-dunkelrot": 12 } });
    expect(full.foliage).not.toBeNull();
    expect(full.foliage!.x).toBeGreaterThan(full.paper.x);
    expect(full.foliage!.y).toBeGreaterThan(full.paper.y - full.foliage!.r);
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
      // default arrangement (the flowers take turns): nelke, rose-creme, rose-rot, nelke, rose-creme, rose-rot, rose-rot
      image: "/api/configurator/preview/kraft_eukalyptus.2_nelke-rot.2_rose-cremeweiss.2_rose-dunkelrot.3~1231233", floristNote: "rund gebunden",
    });
    expect(line.description).toContain("3 × Rose Dunkelrot");
    expect(line.description).toContain("Papier: Kraft");
    expect(line.bouquet).toMatchObject({ paperName: "Kraft", paperPrice: 2, bindingFee: 6 });
    expect(line.floristBudget).toBeUndefined();
    expect(cartItem.snapshot.unitPrice).toBe(36);
    expect(product).toEqual({ sameDayCapable: false, deliverable: true });
    // The customer's own arrangement ends up in the picture of the line.
    const mine = ["rose-dunkelrot", "rose-dunkelrot", "rose-dunkelrot", "rose-cremeweiss", "rose-cremeweiss", "nelke-rot", "nelke-rot"];
    const arranged = resolveLines([{ ...item, bouquet: { ...sel, order: mine } }], [], [], { config: priced });
    expect(arranged.ok && arranged.lines[0].line.image.endsWith("~3332211")).toBe(true);
    expect(arranged.ok && arranged.lines[0].line.unitPrice).toBe(36);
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

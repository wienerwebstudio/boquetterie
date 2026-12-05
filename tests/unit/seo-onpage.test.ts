import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import fs from "node:fs";
import path from "node:path";
import type { Category, CmsPage, DeliveryZone, FAQ, LandingPage, Occasion } from "@/types";
import { CONTENT_MIGRATIONS, migrateDocument } from "@/lib/content-migrations";
import { LANDING_ONPAGE_UPDATES, ONPAGE_FIELD_UPDATES, type LandingOnpageUpdate } from "@/lib/content-updates-onpage";
import { coversAllOfVienna } from "@/lib/delivery";

const read = <T,>(name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${name}.json`), "utf8")) as T;
const landing = { de: read<LandingPage[]>("landing-pages"), en: read<LandingPage[]>("landing-pages-en") };
const faqs = read<FAQ[]>("faqs");
const migration = CONTENT_MIGRATIONS.find((m) => m.id === "2026-12-05-seo-onpage")!;
const docName = (l: "de" | "en") => (l === "de" ? "landing-pages" : "landing-pages-en");

type Obj = Record<string, unknown>;
const get = (o: unknown, p: string) => p.split(".").reduce<unknown>((x, k) => (x && typeof x === "object" ? (x as Obj)[k] : undefined), o);
function set<T>(o: T, p: string, v: unknown): T {
  const [k, ...rest] = p.split(".");
  return { ...(o as Obj), [k]: rest.length ? set((o as Obj)[k], rest.join("."), v) : v } as T;
}

/** The page as the repository had it before the update (what production still stores). */
function previous(page: LandingPage, u: LandingOnpageUpdate): LandingPage {
  let p = structuredClone(page);
  for (const [field, pair] of Object.entries(u.fields ?? {})) p = set(p, field, pair![0]);
  const added = new Set((u.addSections ?? []).map((a) => a.section.heading));
  p.sections = p.sections
    .filter((s) => !added.has(s.heading))
    .map((s) => u.replaceSections?.find((r) => JSON.stringify(r.to) === JSON.stringify(s))?.from ?? s);
  const addedIds = new Set((u.addFaqIds ?? []).map((a) => a.id));
  // f-express/f-today that the page had before stay (only ids missing before were added).
  p.faqIds = p.faqIds.filter((id) => !addedIds.has(id) || PREVIOUS_FAQS[`${page.slug}`]?.includes(id));
  return p;
}
const PREVIOUS_FAQS: Record<string, string[]> = {
  "blumen-heute-liefern-wien": ["f-today"],
  "blumen-am-wochenende-liefern": ["f-today"],
  "same-day-flower-delivery-vienna": ["f-today"],
};

describe("SEO on-page migration (DE/EN topic pages)", () => {
  for (const l of ["de", "en"] as const) {
    it(`turns the previous ${l} pages into the repository pages and is idempotent`, () => {
      for (const u of LANDING_ONPAGE_UPDATES[l]) {
        const repo = landing[l].find((p) => p.slug === u.slug)!;
        expect(repo, u.slug).toBeDefined();
        const old = previous(repo, u);
        expect(old, u.slug).not.toEqual(repo);
        const [migrated] = migrateDocument(migration, docName(l), [old]) as LandingPage[];
        expect(migrated, u.slug).toEqual(repo);
        // The repository already holds the result: nothing changes a second time.
        const once = [repo];
        expect(migrateDocument(migration, docName(l), once), u.slug).toBe(once);
      }
    });
  }

  it("leaves texts edited in the admin alone and never adds a second express section", () => {
    const u = LANDING_ONPAGE_UPDATES.de.find((x) => x.slug === "blumen-heute-liefern-wien")!;
    const old = previous(landing.de.find((p) => p.slug === u.slug)!, u);
    const edited: LandingPage = {
      ...old,
      seo: { title: "Vom Admin geändert", description: "Auch geändert" },
      sections: [...old.sections, { heading: "Express-Lieferung (Admin)", paragraphs: ["Eigener Text"] }],
      faqIds: ["f-express", ...old.faqIds],
    };
    const [next] = migrateDocument(migration, "landing-pages", [edited]) as LandingPage[];
    expect(next.seo).toEqual(edited.seo);
    expect(next.sections).toEqual(edited.sections);
    expect(next.faqIds.filter((id) => id === "f-express")).toHaveLength(1);
  });

  it("changes home H1, /lieferung, the birthday occasion and English titles only while unchanged", () => {
    const homepage = { hero: { eyebrow: "Blumenversand in ganz Wien", headline: "Blumen, die mehr sagen." } };
    expect((migrateDocument(migration, "homepage", homepage) as typeof homepage).hero.eyebrow).toBe("Blumen liefern lassen in ganz Wien");
    const ownHome = { hero: { eyebrow: "Eigenes H1" } };
    expect(migrateDocument(migration, "homepage", ownHome)).toBe(ownHome);

    const pages = [{ slug: "lieferung", title: "Lieferung & Versand", seo: { title: "Lieferung & Versand – Blumen liefern lassen in Wien", description: "Eigener Text" } }, { slug: "faq", title: "Lieferung & Versand" }];
    const nextPages = migrateDocument(migration, "pages", pages) as typeof pages;
    expect(nextPages[0]).toEqual({ slug: "lieferung", title: "Lieferung in Wien: Kosten, Tage und Zeitfenster", seo: { title: "Lieferkosten & Lieferzeiten in Wien", description: "Eigener Text" } });
    expect(nextPages[1]).toBe(pages[1]);

    const occasions = [{ slug: "geburtstag", seo: { title: "Blumen zum Geburtstag – Geburtstagssträuße für Wien", description: "x" } }];
    expect((migrateDocument(migration, "occasions", occasions) as typeof occasions)[0].seo.title).toBe("Geburtstagsblumen Wien – Sträuße bestellen");

    const en = { pages: { lieferung: { title: "Delivery & shipping", seo: { title: "Delivery – Flower Delivery in Vienna, Austria" } } }, categories: { alle: { seo: { title: "Mine" } } } };
    const nextEn = migrateDocument(migration, "i18n-en", en) as typeof en;
    expect(nextEn.pages.lieferung).toEqual({ title: "Delivery in Vienna: fees, days and time slots", seo: { title: "Delivery Areas, Fees & Times in Vienna" } });
    expect(nextEn.categories).toBe(en.categories);
  });

  it("matches the repository content for every non-topic-page field", () => {
    const home = read<Obj>("homepage");
    const lieferung = read<CmsPage[]>("pages").find((p) => p.slug === "lieferung")!;
    const geburtstag = read<Occasion[]>("occasions").find((o) => o.slug === "geburtstag")!;
    const en = read<Obj>("i18n-en");
    const cases: [unknown, Record<string, [string, string]>][] = [
      [home, ONPAGE_FIELD_UPDATES.homepage], [lieferung, ONPAGE_FIELD_UPDATES.lieferung],
      [geburtstag, ONPAGE_FIELD_UPDATES.occasionGeburtstag], [en, ONPAGE_FIELD_UPDATES["i18n-en"]],
    ];
    for (const [doc, updates] of cases) for (const [p, [, to]] of Object.entries(updates)) expect(get(doc, p), p).toBe(to);
  });

  it("states express only with its condition and links only to existing pages", () => {
    const slugs = { de: new Set(landing.de.map((p) => p.slug)), en: new Set(landing.en.map((p) => p.slug)) };
    const faqIds = new Set(faqs.map((f) => f.id));
    for (const l of ["de", "en"] as const) {
      for (const u of LANDING_ONPAGE_UPDATES[l]) {
        const page = landing[l].find((p) => p.slug === u.slug)!;
        for (const id of page.faqIds) expect(faqIds.has(id), `${u.slug}: ${id}`).toBe(true);
        const added = [...(u.addSections ?? []).map((a) => a.section), ...(u.replaceSections ?? []).map((r) => r.to)];
        for (const s of added) {
          const text = s.paragraphs.join(" ");
          if (/1–2 (Stunden|hours)/.test(text)) expect(text, s.heading).toMatch(/je nach Verfügbarkeit|subject to availability/);
          expect(text, s.heading).not.toMatch(/garantiert|guarantee|rund um die Uhr|24\/7|\[…\]/i);
          for (const m of text.matchAll(/\]\(\/([^)]*)\)/g)) expect(slugs[l].has(m[1]), `${u.slug}: /${m[1]}`).toBe(true);
        }
      }
    }
  });
});

/* ---------------- search snippet lengths ---------------- */

/** As rendered: "{title} | Blumora" (layout template), a trailing brand is not doubled (pageMetadata). */
const rendered = (title: string) => `${title.replace(/\s*[|–-]\s*Blumora\s*$/u, "")} | Blumora`;

describe("SEO title and description lengths (German and English)", () => {
  const en = read<{ categories: Record<string, { seo?: Category["seo"] }>; occasions: Record<string, { seo?: Occasion["seo"] }>; pages: Record<string, { seo?: CmsPage["seo"] }> }>("i18n-en");
  const entries: [string, { title?: string; description?: string } | undefined][] = [
    ...landing.de.map((p) => [`de /${p.slug}`, p.seo] as [string, LandingPage["seo"]]),
    ...landing.en.map((p) => [`en /${p.slug}`, p.seo] as [string, LandingPage["seo"]]),
    ...read<Category[]>("categories").map((c) => [`de category ${c.slug}`, c.seo] as [string, Category["seo"]]),
    ...read<Occasion[]>("occasions").map((o) => [`de occasion ${o.slug}`, o.seo] as [string, Occasion["seo"]]),
    ...read<CmsPage[]>("pages").map((p) => [`de page ${p.slug}`, p.seo] as [string, CmsPage["seo"]]),
    ...Object.entries(en.categories).map(([k, c]) => [`en category ${k}`, c.seo] as [string, Category["seo"]]),
    ...Object.entries(en.occasions).map(([k, o]) => [`en occasion ${k}`, o.seo] as [string, Occasion["seo"]]),
    ...Object.entries(en.pages).map(([k, p]) => [`en page ${k}`, p.seo] as [string, CmsPage["seo"]]),
  ];

  it("keeps every title within 60 characters including the brand", () => {
    const long = entries.filter(([, seo]) => seo?.title && rendered(seo.title).length > 60).map(([k, seo]) => `${k}: ${rendered(seo!.title!)}`);
    expect(long).toEqual([]);
  });

  it("keeps every description within 160 characters", () => {
    const long = entries.filter(([, seo]) => (seo?.description?.length ?? 0) > 160).map(([k, seo]) => `${k}: ${seo!.description!.length}`);
    expect(long).toEqual([]);
  });
});

/* ---------------- hero fact "Lieferung in ganz Wien" ---------------- */

describe("coversAllOfVienna", () => {
  const zones = read<DeliveryZone[]>("delivery-zones");

  it("is true with the repository zones, although the Lower Austria zone is active too", () => {
    expect(zones.some((z) => z.active && z.region !== "Wien")).toBe(true);
    expect(coversAllOfVienna(zones)).toBe(true);
  });

  it("is false as soon as one district has no active zone", () => {
    const off = zones.map((z) => (z.id === "wien-fern" ? { ...z, active: false } : z));
    expect(coversAllOfVienna(off)).toBe(false);
    const missing = zones.map((z) => (z.id === "wien-mitte" ? { ...z, postalCodes: z.postalCodes.filter((p) => p !== "1230") } : z));
    expect(coversAllOfVienna(missing)).toBe(false);
    expect(coversAllOfVienna([])).toBe(false);
  });
});

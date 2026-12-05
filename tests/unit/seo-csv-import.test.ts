import { describe, expect, it } from "vitest";
import { buildCsvImport, detectGscTable, MAX_IMPORT_BYTES, mergeCsvImports, parseGscCsv, parseGscDate, parseGscNumber } from "@/lib/seo/csv-import";
import { compareFromImports, windowFromCsv, avgPosition } from "@/lib/seo/aggregate";

const base = { id: "imp-1", importedAt: "2026-12-05T10:00:00.000Z" };

describe("parseGscNumber", () => {
  it("reads English and German formats", () => {
    expect(parseGscNumber("1,234", "int")).toBe(1234);
    expect(parseGscNumber("1.234", "int")).toBe(1234);
    expect(parseGscNumber("1 234", "int")).toBe(1234);
    expect(parseGscNumber("2.86%", "ctr")).toBeCloseTo(0.0286, 6);
    expect(parseGscNumber("2,86 %", "ctr")).toBeCloseTo(0.0286, 6);
    expect(parseGscNumber("12.3", "position")).toBeCloseTo(12.3);
    expect(parseGscNumber("12,3", "position")).toBeCloseTo(12.3);
    expect(parseGscNumber("1.234,5", "position")).toBeCloseTo(1234.5);
    expect(parseGscNumber("", "int")).toBe(0);
    expect(parseGscNumber("-", "position")).toBe(0);
  });

  it("reads dates in ISO, German and US form", () => {
    expect(parseGscDate("2026-12-03")).toBe("2026-12-03");
    expect(parseGscDate("03.12.2026")).toBe("2026-12-03");
    expect(parseGscDate("12/3/2026")).toBe("2026-12-03");
    expect(parseGscDate("gestern")).toBeNull();
  });
});

describe("detectGscTable", () => {
  it("detects the tables of the export by their header (EN + DE)", () => {
    const t = (h: string) => { const r = detectGscTable(h.split(",")); return r.ok ? r.layout.table : r.error; };
    expect(t("Top queries,Clicks,Impressions,CTR,Position")).toBe("queries");
    expect(t("Häufigste Suchanfragen,Klicks,Impressionen,CTR,Position")).toBe("queries");
    expect(t("Top pages,Clicks,Impressions,CTR,Position")).toBe("pages");
    expect(t("Country,Clicks,Impressions,CTR,Position")).toBe("countries");
    expect(t("Land,Klicks,Impressionen,CTR,Position")).toBe("countries");
    expect(t("Device,Clicks,Impressions,CTR,Position")).toBe("devices");
    expect(t("Datum,Klicks,Impressionen,CTR,Position")).toBe("dates");
    expect(t("Filter,Value")).toBe("filters");
    expect(t("Query,Landing Page,Url Clicks,Impressions,Average Position")).toBe("queryPage");
  });

  it("rejects an unknown header with its column list (nothing is guessed)", () => {
    const r = detectGscTable(["Foo", "Bar"]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Foo | Bar");
  });

  it("splits a comparison export into current and previous columns", () => {
    const r = detectGscTable("Top queries,Last 28 days Clicks,Previous 28 days Clicks,Last 28 days Impressions,Previous 28 days Impressions,Last 28 days CTR,Previous 28 days CTR,Last 28 days Position,Previous 28 days Position".split(","));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.layout.current).toEqual({ clicks: 1, impressions: 3, ctr: 5, position: 7 });
    expect(r.layout.previous).toEqual({ clicks: 2, impressions: 4, ctr: 6, position: 8 });
  });
});

describe("parseGscCsv", () => {
  it("handles BOM, quotes with commas and normalises queries", () => {
    const text = "﻿Top queries,Clicks,Impressions,CTR,Position\n\"Blumen, Wien\",3,\"1,234\",0.24%,12.3\nflower delivery vienna austria,1,200,0.5%,24.4\n";
    const r = parseGscCsv("Queries.csv", text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.file.rows[0]).toMatchObject({ key: "blumen, wien", clicks: 3, impressions: 1234, position: 12.3 });
    expect(r.file.rows[1].ctr).toBeCloseTo(0.005);
  });

  it("reads German semicolon exports", () => {
    const r = parseGscCsv("Suchanfragen.csv", "Häufigste Suchanfragen;Klicks;Impressionen;CTR;Position\nblumenabo wien;0;35;0 %;13,8\n");
    expect(r.ok && r.file.rows[0]).toMatchObject({ key: "blumenabo wien", impressions: 35, position: 13.8 });
  });
});

describe("buildCsvImport", () => {
  const files = [
    { name: "Queries.csv", text: "Top queries,Clicks,Impressions,CTR,Position\nflower delivery vienna austria,2,400,0.5%,14.2\n" },
    { name: "Pages.csv", text: "Top pages,Clicks,Impressions,CTR,Position\nhttps://blumora.at/en,2,500,0.4%,16\nhttps://bloomery.at/,1,10,10%,3\n" },
    { name: "Dates.csv", text: "Date,Clicks,Impressions,CTR,Position\n2026-11-06,1,100,1%,20\n2026-12-03,2,300,0.67%,15\n" },
    { name: "Filters.csv", text: "Filter,Value\nSearch type,Web\n" },
  ];

  it("takes the period from Dates.csv and fills every table", () => {
    const r = buildCsvImport({ ...base, files });
    expect(r.ok).toBe(true);
    const imp = r.imports[0];
    expect([imp.from, imp.to]).toEqual(["2026-11-06", "2026-12-03"]);
    expect(imp.queries).toHaveLength(1);
    expect(imp.pages).toHaveLength(2);
    expect(imp.filters).toEqual([["Search type", "Web"]]);
    const w = windowFromCsv(imp);
    expect(w.totals.impressions).toBe(400);
    expect(w.totals.position).toBeCloseTo((100 * 20 + 300 * 15) / 400);
    expect(w.pages.get("/en")?.impressions).toBe(500);
    expect(w.queryPages).toBeNull();
  });

  it("needs a period when there is no Dates.csv", () => {
    const r = buildCsvImport({ ...base, files: [files[0]] });
    expect(r.ok).toBe(false);
    expect(r.errors.join()).toMatch(/Zeitraum fehlt/);
    expect(buildCsvImport({ ...base, files: [files[0]], from: "2026-11-06", to: "2026-12-03" }).ok).toBe(true);
  });

  it("turns a comparison export into two linked periods", () => {
    const cmp = "Top queries,Last 28 days Clicks,Previous 28 days Clicks,Last 28 days Impressions,Previous 28 days Impressions,Last 28 days CTR,Previous 28 days CTR,Last 28 days Position,Previous 28 days Position\nflower delivery vienna,1,0,300,250,0.3%,0%,14.2,17\n";
    const missing = buildCsvImport({ ...base, files: [{ name: "Queries.csv", text: cmp }], from: "2026-11-06", to: "2026-12-03" });
    expect(missing.ok).toBe(false);
    const r = buildCsvImport({ ...base, files: [{ name: "Queries.csv", text: cmp }], from: "2026-11-06", to: "2026-12-03", previousFrom: "2026-10-09", previousTo: "2026-11-05" });
    expect(r.ok).toBe(true);
    expect(r.imports).toHaveLength(2);
    expect(r.imports[1]).toMatchObject({ from: "2026-10-09", to: "2026-11-05", compareOf: "imp-1" });
    expect(r.imports[1].queries[0]).toMatchObject({ impressions: 250, position: 17 });
    const c = compareFromImports(mergeCsvImports([], r.imports));
    expect(c?.previous?.queries.get("flower delivery vienna")?.impressions).toBe(250);
    expect(c?.days).toBe(28);
  });

  it("assigns a per-page query export to that page and ignores its other tables", () => {
    const r = buildCsvImport({ ...base, files, page: "https://blumora.at/blumenversand-wien/" });
    expect(r.ok).toBe(true);
    expect(r.imports[0].queryPages).toEqual([{ query: "flower delivery vienna austria", page: "/blumenversand-wien", clicks: 2, impressions: 400, position: 14.2 }]);
    expect(r.imports[0].pages).toEqual([]);
    expect(r.imports[0].queries).toEqual([]);
  });

  it("rejects uploads above 5 MB and reports unknown files", () => {
    expect(buildCsvImport({ ...base, files: [{ name: "big.csv", text: "x".repeat(MAX_IMPORT_BYTES + 1) }] }).errors[0]).toMatch(/5 MB/);
    const r = buildCsvImport({ ...base, files: [...files, { name: "Odd.csv", text: "Foo,Bar\n1,2\n" }] });
    expect(r.ok).toBe(true);
    expect(r.tables.find((t) => t.name === "Odd.csv")?.table).toBe("unknown");
    expect(r.errors[0]).toMatch(/Odd.csv/);
  });
});

describe("mergeCsvImports", () => {
  it("merges uploads of the same period and replaces query×page rows per page", () => {
    const first = buildCsvImport({ ...base, files: [{ name: "Queries.csv", text: "Top queries,Clicks,Impressions,CTR,Position\nblumenversand wien,0,50,0%,66\n" }], from: "2026-11-06", to: "2026-12-03" }).imports;
    const p1 = buildCsvImport({ ...base, id: "imp-2", files: [{ name: "Queries.csv", text: "Top queries,Clicks,Impressions,CTR,Position\nblumenversand wien,0,30,0%,60\n" }], from: "2026-11-06", to: "2026-12-03", page: "/" }).imports;
    const p2 = buildCsvImport({ ...base, id: "imp-3", files: [{ name: "Queries.csv", text: "Top queries,Clicks,Impressions,CTR,Position\nblumenversand wien,0,20,0%,70\n" }], from: "2026-11-06", to: "2026-12-03", page: "/blumenversand-wien" }).imports;
    let list = mergeCsvImports([], first);
    list = mergeCsvImports(list, p1);
    list = mergeCsvImports(list, p2);
    list = mergeCsvImports(list, p1); // same page again → replaced, not doubled
    expect(list).toHaveLength(1);
    expect(list[0].queries).toHaveLength(1);
    expect(list[0].queryPages.map((r) => r.page).sort()).toEqual(["/", "/blumenversand-wien"]);
    const w = windowFromCsv(list[0]);
    expect(avgPosition(w.queryPages!.get("blumenversand wien")!.get("/")!)).toBe(60);
  });
});

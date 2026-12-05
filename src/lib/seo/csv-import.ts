/**
 * Search Console CSV export → SeoCsvImport (fallback without API access). Pure.
 *
 * Search Console → Leistung → Exportieren → CSV gives one file per table (Queries.csv, Pages.csv,
 * Countries.csv, Devices.csv, Dates.csv, Filters.csv). The table is detected from the header row
 * (English and German aliases); numbers in English and German format are understood. A
 * comparison export ("Datum → Vergleichen") holds two metric groups and yields two periods.
 * A query×page table (Looker Studio, or a query export filtered to one page) is imported as
 * `queryPages` – the only way to see cannibalisation without the API.
 *
 * The German aliases are not yet confirmed with a real export (open action E-3 in
 * docs/SEO-DASHBOARD.md); an unknown header is rejected with its column list – nothing is guessed.
 */
import { parseDelimited } from "@/lib/outreach/import";
import { countryIso3, normalizePagePath, normalizeQuery } from "@/lib/seo/normalize";
import type { SeoCsvImport, SeoCsvRow, SeoDailyTotal, SeoQueryPageRow } from "@/lib/seo/types";

/** Upload limit of one import (all files together). */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
/** Rows kept per table (Search Console exports at most 1,000). */
const MAX_ROWS = 5000;

export type GscTable = "queries" | "pages" | "countries" | "devices" | "dates" | "filters" | "queryPage";
type Metric = "clicks" | "impressions" | "ctr" | "position";

const norm = (h: string) => h.replace(/^﻿/, "").normalize("NFC").trim().toLocaleLowerCase("de-AT").replace(/\s+/g, " ");

const KEY_ALIASES: Record<"query" | "page" | "country" | "device" | "date" | "filter" | "value", string[]> = {
  query: ["top queries", "query", "queries", "search query", "suchanfrage", "suchanfragen", "häufigste suchanfragen", "top-suchanfragen"],
  page: ["top pages", "page", "pages", "landing page", "url", "seite", "seiten", "häufigste seiten", "top-seiten", "zielseite"],
  country: ["country", "countries", "land", "länder"],
  device: ["device", "devices", "gerät", "geräte"],
  date: ["date", "datum"],
  filter: ["filter"],
  value: ["value", "wert"],
};
const METRIC_ALIASES: Record<Metric, string[]> = {
  clicks: ["clicks", "klicks", "url clicks"],
  impressions: ["impressions", "impressionen"],
  ctr: ["ctr", "site ctr", "url ctr", "klickrate", "durchschnittliche ctr"],
  position: ["position", "average position", "durchschnittliche position", "average position (site)"],
};
const PREVIOUS = /\b(previous|vorherige[nrs]?|vorige[nrs]?|vorperiode|vorzeitraum|prior)\b/;

interface MetricCol { metric: Metric; index: number; prefix: string }
export interface GscTableLayout {
  table: GscTable;
  keyIndex: number;
  /** Second key (page) of a query×page table. */
  pageIndex?: number;
  /** Metric columns of the current period, and of the previous one in a comparison export. */
  current: Partial<Record<Metric, number>>;
  previous?: Partial<Record<Metric, number>>;
  /** Labels of the two periods in a comparison export (from the header). */
  labels?: { current: string; previous: string };
}

/** Aliases longest first, so "url clicks" wins over "clicks" and "average position" over "position". */
const ALIAS_LIST = (Object.keys(METRIC_ALIASES) as Metric[])
  .flatMap((metric) => METRIC_ALIASES[metric].map((alias) => ({ metric, alias })))
  .sort((a, b) => b.alias.length - a.alias.length);

function matchMetric(h: string): { metric: Metric; prefix: string } | null {
  const exact = ALIAS_LIST.find((a) => h === a.alias);
  if (exact) return { metric: exact.metric, prefix: "" };
  const suffix = ALIAS_LIST.find((a) => h.endsWith(` ${a.alias}`));
  return suffix ? { metric: suffix.metric, prefix: h.slice(0, -suffix.alias.length - 1).trim() } : null;
}

/** Table type and column layout from the header row; an error with the columns when unknown. */
export function detectGscTable(headers: string[]): { ok: true; layout: GscTableLayout } | { ok: false; error: string } {
  const hs = headers.map(norm);
  const find = (k: keyof typeof KEY_ALIASES) => hs.findIndex((h) => KEY_ALIASES[k].includes(h));
  const unknown = { ok: false as const, error: `Unbekannte Kopfzeile: ${headers.map((h) => h.trim()).join(" | ") || "(leer)"}` };

  const filter = find("filter");
  if (filter !== -1) {
    const value = find("value");
    return { ok: true, layout: { table: "filters", keyIndex: filter, pageIndex: value === -1 ? undefined : value, current: {} } };
  }

  const metrics: MetricCol[] = [];
  hs.forEach((h, index) => {
    const m = matchMetric(h);
    if (m) metrics.push({ ...m, index });
  });
  if (!metrics.some((m) => m.metric === "impressions")) return unknown;

  const q = find("query");
  const p = find("page");
  let table: GscTable;
  let keyIndex: number;
  let pageIndex: number | undefined;
  if (q !== -1 && p !== -1) { table = "queryPage"; keyIndex = q; pageIndex = p; }
  else if (q !== -1) { table = "queries"; keyIndex = q; }
  else if (p !== -1) { table = "pages"; keyIndex = p; }
  else if (find("country") !== -1) { table = "countries"; keyIndex = find("country"); }
  else if (find("device") !== -1) { table = "devices"; keyIndex = find("device"); }
  else if (find("date") !== -1) { table = "dates"; keyIndex = find("date"); }
  else return unknown;

  const prefixes = [...new Set(metrics.map((m) => m.prefix))];
  if (prefixes.length > 2) return unknown;
  const pick = (prefix: string) => Object.fromEntries(metrics.filter((m) => m.prefix === prefix).map((m) => [m.metric, m.index])) as Partial<Record<Metric, number>>;
  if (prefixes.length === 1) return { ok: true, layout: { table, keyIndex, pageIndex, current: pick(prefixes[0]) } };
  // Comparison export: the group named "previous/vorherige" is the earlier one, else the second group.
  const prevPrefix = prefixes.find((x) => PREVIOUS.test(x)) ?? prefixes[1];
  const curPrefix = prefixes.find((x) => x !== prevPrefix)!;
  return { ok: true, layout: { table, keyIndex, pageIndex, current: pick(curPrefix), previous: pick(prevPrefix), labels: { current: curPrefix, previous: prevPrefix } } };
}

/**
 * Numbers of both export languages. Clicks/impressions: `.`, `,`, spaces and `'` are always
 * thousands separators. CTR: `2.86%` / `2,86 %` → 0.0286. Position: the last `.` or `,` is the
 * decimal separator (`12,3`, `12.3`, `1.234,5`). Empty / "-" → 0.
 */
export function parseGscNumber(raw: string, kind: "int" | "ctr" | "position"): number {
  let s = (raw ?? "").replace(/[\s  ']/g, "");
  if (!s || s === "-" || s === "–") return 0;
  if (kind === "int") {
    const n = Number(s.replace(/[.,]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  const pct = s.endsWith("%");
  if (pct) s = s.slice(0, -1);
  const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  if (last !== -1) s = `${s.slice(0, last).replace(/[.,]/g, "")}.${s.slice(last + 1)}`;
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  if (kind === "ctr") return pct || n > 1 ? n / 100 : n;
  return n;
}

/** Dates as YYYY-MM-DD; accepts 2026-12-03, 03.12.2026, 12/3/2026 (US, as Search Console writes it in English). */
export function parseGscDate(raw: string): string | null {
  const s = (raw ?? "").trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}

export interface ParsedGscFile {
  name: string;
  layout: GscTableLayout;
  rows: SeoCsvRow[];
  previousRows?: SeoCsvRow[];
  queryPages?: SeoQueryPageRow[];
  previousQueryPages?: SeoQueryPageRow[];
  dates?: SeoDailyTotal[];
  previousDates?: SeoDailyTotal[];
  filters?: [string, string][];
}

function metricsOf(cells: string[], cols: Partial<Record<Metric, number>>) {
  const at = (i: number | undefined) => (i === undefined ? "" : cells[i] ?? "");
  const clicks = parseGscNumber(at(cols.clicks), "int");
  const impressions = parseGscNumber(at(cols.impressions), "int");
  const position = parseGscNumber(at(cols.position), "position");
  const ctr = cols.ctr === undefined ? undefined : parseGscNumber(at(cols.ctr), "ctr");
  return { clicks, impressions, position, ctr };
}

export function parseGscCsv(name: string, text: string): { ok: true; file: ParsedGscFile } | { ok: false; error: string } {
  const rows = parseDelimited(text);
  if (!rows.length) return { ok: false, error: `${name}: Datei ist leer.` };
  const detected = detectGscTable(rows[0]);
  if (!detected.ok) return { ok: false, error: `${name}: ${detected.error}` };
  const layout = detected.layout;
  const body = rows.slice(1, MAX_ROWS + 1);
  const file: ParsedGscFile = { name, layout, rows: [] };

  if (layout.table === "filters") {
    file.filters = body.map((r) => [r[layout.keyIndex]?.trim() ?? "", layout.pageIndex === undefined ? "" : r[layout.pageIndex]?.trim() ?? ""] as [string, string]).filter(([k]) => k);
    return { ok: true, file };
  }
  const keyOf = (r: string[]) => (r[layout.keyIndex] ?? "").trim();
  const periods = layout.previous ? [layout.current, layout.previous] : [layout.current];
  periods.forEach((cols, i) => {
    const prev = i === 1;
    if (layout.table === "dates") {
      const out: SeoDailyTotal[] = [];
      for (const r of body) {
        const date = parseGscDate(keyOf(r));
        if (!date) continue;
        const m = metricsOf(r, cols);
        out.push({ date, clicks: m.clicks, impressions: m.impressions, position: m.position });
      }
      out.sort((a, b) => (a.date < b.date ? -1 : 1));
      if (prev) file.previousDates = out; else file.dates = out;
      return;
    }
    if (layout.table === "queryPage") {
      const out: SeoQueryPageRow[] = [];
      for (const r of body) {
        const query = normalizeQuery(keyOf(r));
        const page = normalizePagePath((r[layout.pageIndex!] ?? "").trim());
        if (!query) continue;
        const m = metricsOf(r, cols);
        if (m.impressions > 0 || m.clicks > 0) out.push({ query, page, clicks: m.clicks, impressions: m.impressions, position: m.position });
      }
      if (prev) file.previousQueryPages = out; else file.queryPages = out;
      return;
    }
    const out: SeoCsvRow[] = [];
    for (const r of body) {
      const raw = keyOf(r);
      if (!raw) continue;
      const key = layout.table === "queries" ? normalizeQuery(raw) : layout.table === "pages" ? raw : layout.table === "countries" ? countryIso3(raw) : raw;
      const m = metricsOf(r, cols);
      if (m.impressions > 0 || m.clicks > 0) out.push({ key, ...m });
    }
    if (prev) file.previousRows = out; else file.rows = out;
  });
  return { ok: true, file };
}

export interface CsvImportInput {
  files: { name: string; text: string }[];
  id: string;
  importedAt: string;
  /** Period from the form – required unless a Dates table gives it. */
  from?: string;
  to?: string;
  /** Previous period of a comparison export (form). */
  previousFrom?: string;
  previousTo?: string;
  /** A query export filtered to ONE page (Search Console → Filter "Seite = …"): its queries become query×page rows. */
  page?: string;
}
export interface CsvImportResult {
  ok: boolean;
  imports: SeoCsvImport[];
  errors: string[];
  /** Detected table per file. */
  tables: { name: string; table: GscTable | "unknown" }[];
}

const isDate = (s: string | undefined): s is string => Boolean(s && /^\d{4}-\d{2}-\d{2}$/.test(s));

function emptyImport(id: string, importedAt: string, fileNames: string[], from: string, to: string): SeoCsvImport {
  return { id, importedAt, fileNames, from, to, queries: [], pages: [], countries: [], devices: [], dates: [], queryPages: [], filters: [] };
}

/** Parses all files of one upload into one snapshot (two for a comparison export). */
export function buildCsvImport(input: CsvImportInput): CsvImportResult {
  const errors: string[] = [];
  const tables: CsvImportResult["tables"] = [];
  const size = input.files.reduce((s, f) => s + f.text.length, 0);
  if (size > MAX_IMPORT_BYTES) return { ok: false, imports: [], errors: ["Upload ist größer als 5 MB."], tables };
  if (!input.files.length) return { ok: false, imports: [], errors: ["Keine Datei ausgewählt."], tables };

  const parsed: ParsedGscFile[] = [];
  for (const f of input.files) {
    const r = parseGscCsv(f.name, f.text);
    if (r.ok) { parsed.push(r.file); tables.push({ name: f.name, table: r.file.layout.table }); }
    else { errors.push(r.error); tables.push({ name: f.name, table: "unknown" }); }
  }
  if (!parsed.length) return { ok: false, imports: [], errors, tables };

  const dates = parsed.find((p) => p.dates?.length);
  const from = dates?.dates?.[0]?.date ?? input.from;
  const to = dates?.dates?.[dates.dates.length - 1]?.date ?? input.to;
  if (!isDate(from) || !isDate(to) || from > to) {
    return { ok: false, imports: [], errors: [...errors, "Zeitraum fehlt: Dates.csv mit hochladen oder „von/bis“ angeben."], tables };
  }
  const hasPrevious = parsed.some((p) => p.layout.previous);
  const prevFrom = dates?.previousDates?.[0]?.date ?? input.previousFrom;
  const prevTo = dates?.previousDates?.[dates.previousDates.length - 1]?.date ?? input.previousTo;
  if (hasPrevious && (!isDate(prevFrom) || !isDate(prevTo) || prevFrom > prevTo || prevTo >= from)) {
    return { ok: false, imports: [], errors: [...errors, "Vergleichs-Export: den vorherigen Zeitraum (von/bis) angeben – er muss vor dem aktuellen liegen."], tables };
  }

  const names = input.files.map((f) => f.name);
  const cur = emptyImport(input.id, input.importedAt, names, from, to);
  const prev = hasPrevious ? { ...emptyImport(`${input.id}-prev`, input.importedAt, names, prevFrom!, prevTo!), compareOf: input.id } : null;
  const filterPage = input.page?.trim() ? normalizePagePath(input.page) : null;

  for (const p of parsed) {
    // A per-page export only contributes its queries; its other tables cover just that page.
    if (filterPage && p.layout.table !== "queries") continue;
    const fill = (target: SeoCsvImport, rows: SeoCsvRow[] | undefined, qp: SeoQueryPageRow[] | undefined, ds: SeoDailyTotal[] | undefined) => {
      switch (p.layout.table) {
        case "queries":
          if (filterPage) target.queryPages.push(...(rows ?? []).map((r) => ({ query: r.key, page: filterPage, clicks: r.clicks, impressions: r.impressions, position: r.position })));
          else target.queries = rows ?? [];
          break;
        case "pages": target.pages = rows ?? []; break;
        case "countries": target.countries = rows ?? []; break;
        case "devices": target.devices = rows ?? []; break;
        case "dates": target.dates = ds ?? []; break;
        case "queryPage": target.queryPages.push(...(qp ?? [])); break;
        case "filters": target.filters = p.filters ?? []; break;
      }
    };
    fill(cur, p.rows, p.queryPages, p.dates);
    if (prev && p.layout.previous) fill(prev, p.previousRows, p.previousQueryPages, p.previousDates);
  }
  return { ok: true, imports: prev ? [cur, prev] : [cur], errors, tables };
}

/**
 * Adds new snapshots to the stored list. A snapshot for the same period is merged: tables present
 * in the new upload replace the old ones; query×page rows are replaced per page (so per-page
 * exports can be uploaded one after another). Newest first, at most `keep` periods.
 */
export function mergeCsvImports(existing: SeoCsvImport[], incoming: SeoCsvImport[], keep = 12): SeoCsvImport[] {
  const list = [...existing];
  for (const inc of incoming) {
    const idx = list.findIndex((e) => e.from === inc.from && e.to === inc.to);
    if (idx === -1) { list.unshift(inc); continue; }
    const old = list[idx];
    const pagesInNew = new Set(inc.queryPages.map((r) => r.page));
    const merged: SeoCsvImport = {
      ...old,
      importedAt: inc.importedAt,
      fileNames: [...new Set([...old.fileNames, ...inc.fileNames])],
      compareOf: old.compareOf,
      queries: inc.queries.length ? inc.queries : old.queries,
      pages: inc.pages.length ? inc.pages : old.pages,
      countries: inc.countries.length ? inc.countries : old.countries,
      devices: inc.devices.length ? inc.devices : old.devices,
      dates: inc.dates.length ? inc.dates : old.dates,
      filters: inc.filters.length ? inc.filters : old.filters,
      queryPages: [...old.queryPages.filter((r) => !pagesInNew.has(r.page)), ...inc.queryPages],
    };
    list[idx] = merged;
  }
  // Re-point comparison links whose partner was merged into an existing snapshot.
  for (const inc of incoming) {
    if (!inc.compareOf) continue;
    const self = list.find((e) => e.from === inc.from && e.to === inc.to);
    const partner = incoming.find((x) => x.id === inc.compareOf);
    const partnerStored = partner && list.find((e) => e.from === partner.from && e.to === partner.to);
    if (self && partnerStored) self.compareOf = partnerStored.id;
  }
  return list.sort((a, b) => (a.to === b.to ? (a.from < b.from ? 1 : -1) : a.to < b.to ? 1 : -1)).slice(0, keep);
}

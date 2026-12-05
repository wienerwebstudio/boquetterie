"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-session";
import {
  canPersistData, getSeoConfigDoc, getSeoCsvImports, getSeoKeywords, getSeoManualSnapshots, getSeoTaskStates, saveSeoConfigDoc, saveSeoCsvImports,
  saveSeoKeywords, saveSeoManualSnapshots, saveSeoTaskStates,
} from "@/lib/cms";
import { getLocalNow } from "@/lib/delivery";
import { LOCALES } from "@/i18n/config";
import { mergeSeoConfig } from "@/lib/seo/config";
import { normalizePagePath, normalizeQuery } from "@/lib/seo/normalize";
import { applyTaskStatus } from "@/lib/seo/tasks";
import { runSeoSync } from "@/lib/seo/sync";
import type { SeoIntent, SeoTaskStatus } from "@/lib/seo/types";

/**
 * Server Actions of the SEO module. Each one checks the admin session itself; they only write
 * the module's own runtime documents (never content, never the live site, never Google).
 */

const BASE = "/admin/seo";
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
function done(tab: string, msg: string): never {
  revalidatePath(BASE);
  redirect(`${BASE}?tab=${tab}&ok=${encodeURIComponent(msg)}`);
}
function fail(tab: string, msg: string): never {
  redirect(`${BASE}?tab=${tab}&err=${encodeURIComponent(msg)}`);
}

async function guard(tab: string) {
  await requireAdmin();
  if (!(await canPersistData())) fail(tab, "Kein Speicher verfügbar – ohne Datenbank können SEO-Daten nicht gespeichert werden.");
}

const STATUSES: SeoTaskStatus[] = ["open", "doing", "done", "dismissed"];

export async function setSeoTaskStatusAction(fd: FormData) {
  await guard("aufgaben");
  const id = str(fd, "id");
  const status = str(fd, "status") as SeoTaskStatus;
  if (!/^seo-[a-z0-9]+$/.test(id) || !STATUSES.includes(status)) fail("aufgaben", "Ungültige Aufgabe.");
  const num = (k: string) => {
    const n = Number(fd.get(k));
    return Number.isFinite(n) ? n : 0;
  };
  const today = getLocalNow().date;
  const states = await getSeoTaskStates();
  const next = applyTaskStatus(states, {
    id, status,
    note: fd.has("note") ? str(fd, "note") : undefined,
    score: num("score"),
    baseline: status === "done"
      ? { date: today, clicks: num("clicks"), impressions: num("impressions"), position: num("position"), revenue: num("revenue"), days: num("days") || 28 }
      : undefined,
  }, new Date().toISOString());
  await saveSeoTaskStates(next);
  done("aufgaben", "Aufgabe aktualisiert.");
}

const INTENTS: SeoIntent[] = ["transactional", "commercial", "local", "informational", "unknown"];

export async function addSeoKeywordAction(fd: FormData) {
  await guard("suchanfragen");
  const query = normalizeQuery(str(fd, "query")).slice(0, 120);
  if (!query) fail("suchanfragen", "Bitte eine Suchanfrage angeben.");
  const locale = str(fd, "locale") || "de";
  if (!(LOCALES as readonly string[]).includes(locale)) fail("suchanfragen", "Unbekannte Sprache.");
  const target = str(fd, "targetPath");
  const intent = str(fd, "intent") as SeoIntent;
  const list = await getSeoKeywords();
  if (list.some((k) => normalizeQuery(k.query) === query)) fail("suchanfragen", "Diese Suchanfrage wird schon beobachtet.");
  list.push({
    id: `kw-${Date.now().toString(36)}`,
    query,
    locale,
    targetPath: target ? normalizePagePath(target) : undefined,
    newPageNeeded: fd.get("newPageNeeded") === "on" || undefined,
    intent: INTENTS.includes(intent) ? intent : undefined,
    source: str(fd, "source") === "hypothese" ? "hypothese" : str(fd, "source") === "owner" ? "owner" : "gsc",
    note: str(fd, "note").slice(0, 300) || undefined,
    createdAt: new Date().toISOString(),
  });
  await saveSeoKeywords(list);
  done("suchanfragen", "Keyword wird beobachtet.");
}

export async function removeSeoKeywordAction(fd: FormData) {
  await guard("suchanfragen");
  const id = str(fd, "id");
  await saveSeoKeywords((await getSeoKeywords()).filter((k) => k.id !== id));
  done("suchanfragen", "Keyword entfernt.");
}

const numOrUndef = (v: string) => {
  if (!v) return undefined;
  const n = Number(v.replace(/[.\s]/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Owner figures from Search Console (indexing report, positions "query = 12,3" one per line). */
export async function saveSeoManualSnapshotAction(fd: FormData) {
  await guard("indexierung");
  const date = str(fd, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail("indexierung", "Bitte ein Datum angeben.");
  const positions = str(fd, "positions").split(/\n/).map((line) => {
    const m = /^(.+?)\s*[=:;\t]\s*([\d.,]+)\s*$/.exec(line.trim());
    return m ? { query: normalizeQuery(m[1]), position: Number(m[2].replace(",", ".")) } : null;
  }).filter((p): p is { query: string; position: number } => Boolean(p && p.query && Number.isFinite(p.position)));
  const list = await getSeoManualSnapshots();
  const snap = {
    id: `snap-${date}`,
    date,
    source: "owner" as const,
    note: str(fd, "note").slice(0, 300) || undefined,
    positions: positions.length ? positions : undefined,
    indexing: {
      discovered: numOrUndef(str(fd, "discovered")), indexed: numOrUndef(str(fd, "indexed")), notIndexed: numOrUndef(str(fd, "notIndexed")),
      discoveredNotIndexed: numOrUndef(str(fd, "discoveredNotIndexed")), impressions: numOrUndef(str(fd, "impressions")),
      clicks: numOrUndef(str(fd, "clicks")), externalLinks: numOrUndef(str(fd, "externalLinks")),
    },
  };
  await saveSeoManualSnapshots([...list.filter((s) => s.id !== snap.id), snap].sort((a, b) => (a.date < b.date ? -1 : 1)));
  done("indexierung", "Stichtagswerte gespeichert.");
}

export async function deleteSeoImportAction(fd: FormData) {
  await guard("daten");
  const id = str(fd, "id");
  const list = await getSeoCsvImports();
  await saveSeoCsvImports(list.filter((i) => i.id !== id).map((i) => (i.compareOf === id ? { ...i, compareOf: undefined } : i)));
  done("daten", "Import gelöscht.");
}

const listOf = (v: string) => v.split(/[,\n]/).map((x) => x.trim().toLocaleLowerCase("de-AT")).filter(Boolean).slice(0, 200);

/** Settings: brand/competitor terms, thresholds, CTR assumption ("1=0,28; 2=0,16 …"). */
export async function saveSeoConfigAction(fd: FormData) {
  await guard("daten");
  const current = mergeSeoConfig(await getSeoConfigDoc());
  const n = (k: string, def: number) => {
    const v = Number(str(fd, k).replace(",", "."));
    return str(fd, k) && Number.isFinite(v) ? v : def;
  };
  const prior = str(fd, "ctrPrior").split(/[;\n]/).map((p) => {
    const m = /^\s*([\d.,]+)\s*[=:]\s*([\d.,]+)\s*$/.exec(p);
    return m ? ([Number(m[1].replace(",", ".")), Number(m[2].replace(",", "."))] as [number, number]) : null;
  }).filter((p): p is [number, number] => Boolean(p && p[0] >= 1 && p[1] >= 0 && p[1] <= 1));
  const next = mergeSeoConfig({
    ...current,
    brandTerms: listOf(str(fd, "brandTerms")),
    legacyBrandTerms: listOf(str(fd, "legacyBrandTerms")),
    competitorTerms: listOf(str(fd, "competitorTerms")),
    quickWin: { minPosition: n("qwMin", current.quickWin.minPosition), maxPosition: n("qwMax", current.quickWin.maxPosition), minImpressions: n("qwImpr", current.quickWin.minImpressions) },
    cannibalisation: { minShare: n("cnShare", current.cannibalisation.minShare * 100) / 100, minImpressions: n("cnImpr", current.cannibalisation.minImpressions) },
    ctrPrior: prior.length >= 2 ? prior : current.ctrPrior,
    useGrossProfit: str(fd, "basis") !== "umsatz",
  });
  await saveSeoConfigDoc(next);
  done("daten", "Einstellungen gespeichert.");
}

export async function resetSeoConfigAction() {
  await guard("daten");
  await saveSeoConfigDoc(null);
  done("daten", "Einstellungen auf Standard zurückgesetzt.");
}

/** "Jetzt synchronisieren" – same as the daily cron (API mode only). */
export async function runSeoSyncAction() {
  await guard("daten");
  const r = await runSeoSync();
  if ("skipped" in r) fail("daten", "Search-Console-API ist nicht eingerichtet (GSC_SERVICE_ACCOUNT_JSON, GSC_SITE_URL).");
  if (!r.ok) fail("daten", `Search Console antwortet mit ${r.status} (${r.path}). Bei 401/403: Service-Account in Search Console als Nutzer hinzufügen.`);
  done("daten", `Synchronisiert: ${r.days} Tage, ${r.rows} Zeilen${r.backfilled ? `, Monat ${r.backfilled} nachgeladen` : ""}${r.inspected ? `, ${r.inspected} URLs geprüft` : ""}.`);
}

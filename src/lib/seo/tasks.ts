/**
 * Prioritised SEO task list (docs/seo/SEO-MODUL.md §8). Pure.
 *
 * Tasks are recomputed from the data on every view; only their STATE (open/doing/done/dismissed,
 * note, baseline) is stored (`seo-tasks`). One task per (action, page) bundles all its queries;
 * score = highest single score + 10 % of the others (max. 100). Nothing is ever changed on the
 * live site – every task links to the admin editor where a person makes the change.
 */
import type { SeoActionType, SeoEffort, SeoTaskBaseline, SeoTaskState, SeoTaskStatus } from "@/lib/seo/types";
import type { Candidate, ProtectCandidate } from "@/lib/seo/analysis";
import { EFFORT } from "@/lib/seo/score";
import { pageKind, pageLocale } from "@/lib/seo/normalize";

export const ACTION_LABELS: Record<SeoActionType, string> = {
  indexability: "Indexierbarkeit",
  cannibalisation: "Kannibalisierung",
  language: "Sprachversion",
  "target-page": "Zielseite fehlt",
  snippet: "Snippet (Title/Description)",
  "content-links": "Inhalt & interne Links",
  protect: "Verlust-Schutz",
};

/** Chapter in docs/ that explains how to work on the task. */
export const ACTION_DOCS: Record<SeoActionType, string> = {
  indexability: "docs/seo/INDEXIERBARKEIT.md",
  cannibalisation: "docs/seo/KEYWORD-MAPPING.md",
  language: "docs/seo/INTERNATIONAL.md",
  "target-page": "docs/seo/KEYWORD-MAPPING.md",
  snippet: "docs/seo/ONPAGE.md",
  "content-links": "docs/seo/INTERNAL-LINKING.md",
  protect: "docs/SEO-DASHBOARD.md",
};

export interface SeoTask {
  id: string;
  type: SeoActionType;
  /** Page the task is about; for unknown ranking pages `query:<q>`. */
  target: string;
  page: string | null;
  title: string;
  reason: string;
  score: number;
  ev: number;
  unit: "eur" | "clicks";
  effort: SeoEffort;
  queries: { query: string; position: number; impressions: number; clicks: number; score: number }[];
  editorHref: string;
  doc: string;
  /** Extra warning shown with the task (doorway pages, owner decision …). */
  caution?: string;
  status: SeoTaskStatus;
  note?: string;
  state?: SeoTaskState;
}

/** FNV-1a 32 bit – stable, short ids without crypto. */
export function hash32(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
export const taskId = (type: SeoActionType, target: string) => `seo-${hash32(`${type}|${target}`)}`;

/** Admin editor for a public path. */
export function editorFor(path: string | null): string {
  if (!path) return "/admin/landingpages";
  switch (pageKind(path)) {
    case "home": return "/admin/startseite";
    case "product": return "/admin/produkte";
    case "category": return "/admin/kategorien";
    case "occasion": return "/admin/anlaesse";
    case "landing": return "/admin/landingpages";
    case "faq": return "/admin/faq";
    default: return "/admin/einstellungen";
  }
}

function titleFor(type: SeoActionType, page: string | null, firstQuery: string): string {
  const where = page ?? `„${firstQuery}“ (rankende Seite unbekannt)`;
  switch (type) {
    case "indexability": return `Indexierbarkeit von ${where} klären`;
    case "cannibalisation": return `Primäre URL für „${firstQuery}“ festlegen`;
    case "language": return `Passende Sprachversion für ${where} stärken`;
    case "target-page": return `Prüfen, ob eine eigene Seite für „${firstQuery}“ echten Mehrwert hätte`;
    case "snippet": return `Snippet für ${where} überarbeiten`;
    case "content-links": return `Inhalt und interne Links für ${where} ausbauen`;
    case "protect": return `Klickverlust auf Umsatz-Seite ${where} prüfen`;
  }
}

const fmtPos = (n: number) => n.toLocaleString("de-AT", { maximumFractionDigits: 1 });
const fmtPct = (n: number) => `${(n * 100).toLocaleString("de-AT", { maximumFractionDigits: 1 })} %`;

function reasonFor(type: SeoActionType, c: Candidate): string {
  const base = `Position ${fmtPos(c.current.position)}, ${c.current.impressions} Impressionen, CTR ${fmtPct(c.current.ctr)} (erwartet ${fmtPct(c.expected)}, Annahme/eigene Kurve)`;
  const trend = c.previous ? `; Vorzeitraum Position ${fmtPos(c.previous.position)}, ${c.previous.impressions} Impressionen` : "";
  switch (type) {
    case "indexability": return `${base}${trend}. Die Zielseite ist nicht in der Sitemap (noindex) oder laut URL-Prüfung nicht indexiert.`;
    case "cannibalisation": return `${base}${trend}. Mehrere eigene URLs teilen sich die Impressionen dieser Suchanfrage.`;
    case "language": return `${base}${trend}. Die Sprache der Suche passt nicht zur Sprache der rankenden Seite.`;
    case "target-page": return `${base}${trend}. Laut Keyword-Mapping gibt es keine passende Seite.`;
    case "snippet": return `${base}${trend}. Gute Position, aber deutlich weniger Klicks als erwartet.`;
    case "content-links": return `${base}${trend}. Seite 2–3: Inhalt und interne Verlinkung entscheiden.`;
    default: return base;
  }
}

const CAUTION: Partial<Record<SeoActionType, string>> = {
  "target-page": "Nur anlegen, wenn die Seite eigenständigen Nutzen hat – keine Doorway- oder Massen-Seiten (Bezirk × Anlass × Sprache). Nie automatisch.",
  indexability: "Nicht automatisch indexierbar machen: Gründe in INDEXIERBARKEIT.md prüfen (z. B. Abo deaktiviert = Inhaber-Entscheidung, kein Fake-Angebot).",
};

export interface BuildTasksInput {
  candidates: Candidate[];
  protect: ProtectCandidate[];
  states: SeoTaskState[];
  /** Include done/dismissed tasks (for the status filter). */
  includeClosed?: boolean;
}

/** Bundles candidates per (action, page), merges stored state, sorts by score. */
export function buildTasks({ candidates, protect, states, includeClosed = false }: BuildTasksInput): SeoTask[] {
  const groups = new Map<string, { type: SeoActionType; target: string; page: string | null; items: Candidate[] }>();
  for (const c of candidates) {
    if (!c.action) continue;
    const target = c.action === "cannibalisation" ? `query:${c.query}` : c.page ?? `query:${c.query}`;
    const key = `${c.action}|${target}`;
    const g = groups.get(key) ?? { type: c.action, target, page: c.page, items: [] };
    g.items.push(c);
    groups.set(key, g);
  }
  const byId = new Map(states.map((s) => [s.id, s]));
  const tasks: SeoTask[] = [];
  for (const g of groups.values()) {
    const items = [...g.items].sort((a, b) => b.result.score - a.result.score || b.result.ev - a.result.ev);
    const [first, ...rest] = items;
    const score = Math.min(100, Math.round(first.result.score + 0.1 * rest.reduce((s, c) => s + c.result.score, 0)));
    const id = taskId(g.type, g.target);
    tasks.push({
      id,
      type: g.type,
      target: g.target,
      page: g.page,
      title: titleFor(g.type, g.type === "cannibalisation" ? null : g.page, first.query),
      reason: reasonFor(g.type, first) + (rest.length ? ` Dazu ${rest.length} weitere Suchanfrage${rest.length === 1 ? "" : "n"}.` : ""),
      score,
      ev: items.reduce((s, c) => s + c.result.ev, 0),
      unit: first.result.unit,
      effort: EFFORT[g.type],
      queries: items.map((c) => ({ query: c.query, position: c.current.position, impressions: c.current.impressions, clicks: c.current.clicks, score: c.result.score })),
      editorHref: editorFor(g.page),
      doc: ACTION_DOCS[g.type],
      caution: CAUTION[g.type],
      status: "open",
    });
  }
  for (const p of protect) {
    tasks.push({
      id: taskId("protect", p.page),
      type: "protect",
      target: p.page,
      page: p.page,
      title: titleFor("protect", p.page, ""),
      reason: `${p.prevClicks} → ${p.clicks} Klicks gegenüber dem Vorzeitraum; organischer Umsatz der Seite ${p.revenue.toLocaleString("de-AT", { style: "currency", currency: "EUR" })}. Prüfen, was sich geändert hat (Title, Inhalt, Indexierung, Wettbewerb).`,
      score: p.score,
      ev: p.ev,
      unit: p.unit,
      effort: "S",
      queries: [],
      editorHref: editorFor(p.page),
      doc: ACTION_DOCS.protect,
      status: "open",
    });
  }
  const out: SeoTask[] = [];
  for (const t of tasks) {
    const st = byId.get(t.id);
    if (st) {
      t.status = st.status;
      t.note = st.note;
      t.state = st;
      // A dismissed task only comes back when its score rose by ≥ 20 points.
      if (st.status === "dismissed" && t.score >= (st.dismissedScore ?? 0) + 20) t.status = "open";
    }
    if (!includeClosed && (t.status === "done" || t.status === "dismissed")) continue;
    out.push(t);
  }
  const rank: Record<SeoTaskStatus, number> = { doing: 0, open: 1, done: 2, dismissed: 3 };
  return out.sort((a, b) => rank[a.status] - rank[b.status] || b.score - a.score || (a.id < b.id ? -1 : 1));
}

/** New state list after a status change. `done` stores the baseline, `dismissed` the score. */
export function applyTaskStatus(
  states: SeoTaskState[],
  change: { id: string; status: SeoTaskStatus; note?: string; score?: number; baseline?: SeoTaskBaseline },
  now: string,
): SeoTaskState[] {
  const prev = states.find((s) => s.id === change.id);
  const next: SeoTaskState = {
    id: change.id,
    status: change.status,
    note: change.note !== undefined ? change.note.trim().slice(0, 500) || undefined : prev?.note,
    updatedAt: now,
    baseline: change.status === "done" ? change.baseline ?? prev?.baseline : prev?.baseline,
    dismissedScore: change.status === "dismissed" ? change.score ?? prev?.dismissedScore : prev?.dismissedScore,
  };
  return [...states.filter((s) => s.id !== change.id), next];
}

/** Before/after comparison once 28 days have passed since the baseline. */
export function baselineComparison(state: SeoTaskState | undefined, today: string, current: Omit<SeoTaskBaseline, "date" | "days">) {
  if (!state?.baseline || state.status !== "done") return null;
  const since = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${state.baseline.date}T00:00:00Z`)) / 86_400_000);
  if (since < 28) return { ready: false as const, daysLeft: 28 - since, before: state.baseline };
  return { ready: true as const, daysLeft: 0, before: state.baseline, after: current };
}

/** Language of a task's page (filter). */
export const taskLocale = (t: SeoTask) => (t.page ? pageLocale(t.page) : "–");

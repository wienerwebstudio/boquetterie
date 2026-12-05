import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, BadgeEuro, Eye, Gauge, MousePointerClick, Target } from "lucide-react";
import { Banner, Card, EmptyState, Field, Stat, Table, Td, Th, inputCls } from "@/components/admin/controls";
import { cn, formatDateTime, formatPrice } from "@/lib/format";
import { avgPosition, ctrOf } from "@/lib/seo/aggregate";
import { ACTION_LABELS, baselineComparison, taskLocale, type SeoTask } from "@/lib/seo/tasks";
import type { SeoModuleData } from "@/lib/seo/load";
import type { QueryStats, RankingChange } from "@/lib/seo/analysis";
import {
  addSeoKeywordAction, deleteSeoImportAction, removeSeoKeywordAction, resetSeoConfigAction, runSeoSyncAction, saveSeoConfigAction,
  saveSeoManualSnapshotAction, setSeoTaskStatusAction,
} from "@/app/admin/seo/actions";
import { LOCALES } from "@/i18n/config";

/** Tabs of /admin/seo (Server Components; forms post to Server Actions or /admin/seo/import). */

type D = SeoModuleData;
const num = (n: number) => n.toLocaleString("de-AT");
const pos = (n: number | null | undefined) => (n ? n.toLocaleString("de-AT", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "–");
const pct = (n: number | null | undefined) => (n === null || n === undefined ? "–" : `${(n * 100).toLocaleString("de-AT", { maximumFractionDigits: 2 })} %`);
const ev = (v: number, unit: "eur" | "clicks") => (unit === "eur" ? `${formatPrice(v)} (geschätzt)` : `${v.toLocaleString("de-AT", { maximumFractionDigits: 1 })} Klicks (geschätzt)`);
const Muted = ({ children }: { children: ReactNode }) => <p className="text-[13px] leading-relaxed text-[#5f5c56]">{children}</p>;
const Src = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-[#f1ede6] px-2 py-0.5 text-[11.5px] font-semibold text-[#4f4c47]">{children}</span>;
const btn = "inline-flex h-9 items-center justify-center rounded-md bg-[#17301f] px-3.5 text-[13px] font-semibold text-white hover:bg-[#0a6644]";
const btnGhost = "inline-flex h-8 items-center justify-center rounded-md border border-[#e7e2d9] bg-white px-2.5 text-[12.5px] font-semibold text-[#4f4c47] hover:border-[#0f9466]";

export function sourceLabel(d: D): string {
  if (d.mode === "api") return `Search Console API, ${d.cmp?.current.from} – ${d.cmp?.current.to}`;
  if (d.mode === "csv") return `CSV ${d.cmp?.current.from} – ${d.cmp?.current.to}`;
  return "keine Search-Console-Daten";
}

function NoData() {
  return (
    <EmptyState>
      Noch keine Search-Console-Daten. Im Tab <Link className="font-semibold text-[#0a6644] underline" href="/admin/seo?tab=daten">Daten</Link> einen
      CSV-Export importieren (Search Console → Leistung → Exportieren) oder die API einrichten (docs/SEO-DASHBOARD.md).
    </EmptyState>
  );
}

function Delta({ cur, prev, better = "up" }: { cur: number; prev: number | null | undefined; better?: "up" | "down" }) {
  if (prev === null || prev === undefined || prev === 0) return null;
  const diff = cur - prev;
  if (Math.abs(diff) < 0.05) return null;
  const good = better === "up" ? diff > 0 : diff < 0;
  return <span className={cn("ml-1 text-[11.5px] font-semibold", good ? "text-[#0a6644]" : "text-[#b42318]")}>{diff > 0 ? "+" : ""}{diff.toLocaleString("de-AT", { maximumFractionDigits: 1 })}</span>;
}

/* ---------------- Aufgaben ---------------- */

const STATUS_LABEL: Record<SeoTask["status"], string> = { open: "Offen", doing: "In Arbeit", done: "Erledigt", dismissed: "Verworfen" };

export function TasksTab({ d, status }: { d: D; status: string }) {
  if (!d.cmp) return <NoData />;
  const show = d.tasks.filter((t) => (status === "alle" ? true : status === "erledigt" ? t.status === "done" || t.status === "dismissed" : t.status === "open" || t.status === "doing"));
  const pageFigures = (t: SeoTask) => {
    const m = t.page ? d.cmp!.current.pages.get(t.page) : undefined;
    return { clicks: m?.clicks ?? 0, impressions: m?.impressions ?? 0, position: m ? Math.round(avgPosition(m) * 10) / 10 : 0, revenue: t.page ? d.organic.current.byLanding.get(t.page)?.revenue ?? 0 : 0 };
  };
  return (
    <div className="space-y-5">
      <Muted>
        Jede Aufgabe bündelt die Suchanfragen einer Seite und Aktion. Score 0–100 = Rangfolge nach geschätztem zusätzlichem {d.organic.value.profit > 0 ? "Rohertrag" : "Klickpotenzial (noch kein organischer Umsatz → Klick-Modus)"} pro Aufwand – keine Prognose.
        Erwartete CTR je Position ist eine <strong>Annahme</strong>, die mit eigenen Daten nachgeschärft wird (Tab Daten). Nichts wird automatisch geändert.
      </Muted>
      <nav aria-label="Status" className="flex flex-wrap gap-1.5">
        {[["offen", "Offen & in Arbeit"], ["erledigt", "Erledigt & verworfen"], ["alle", "Alle"]].map(([id, label]) => (
          <Link key={id} href={`/admin/seo?tab=aufgaben&status=${id}&range=${d.range}`} aria-current={status === id ? "true" : undefined}
            className={cn("rounded-full border px-3 py-1 text-[13px] font-semibold", status === id ? "border-[#0f9466] bg-[#e2f6ec] text-[#0a6644]" : "border-[#e7e2d9] bg-white text-[#4f4c47]")}>{label}</Link>
        ))}
      </nav>
      {!show.length ? <EmptyState>Keine Aufgaben in dieser Ansicht.</EmptyState> : show.map((t) => {
        const fig = pageFigures(t);
        const cmp = baselineComparison(t.state, d.today, { ...fig });
        return (
          <Card key={t.id} title={<span className="flex flex-wrap items-center gap-2"><span className="rounded-md bg-[#17301f] px-2 py-0.5 text-[13px] font-bold tabular-nums text-white">{t.score}</span>{t.title}</span>}
            description={<>{ACTION_LABELS[t.type]} · Aufwand {t.effort} · Sprache {taskLocale(t).toUpperCase()} · Wert {ev(t.ev, t.unit)} · Status {STATUS_LABEL[t.status]}</>}>
            <div className="space-y-3 text-[13.5px]">
              <p>{t.reason}</p>
              {t.caution && <Banner tone="warn">{t.caution}</Banner>}
              {t.queries.length > 0 && (
                <p className="text-[#5f5c56]">Suchanfragen: {t.queries.slice(0, 8).map((q) => `„${q.query}“ (Pos. ${pos(q.position)}, ${q.impressions} Impr.)`).join(" · ")}{t.queries.length > 8 ? ` · +${t.queries.length - 8}` : ""}</p>
              )}
              <p className="flex flex-wrap gap-3">
                <Link href={t.editorHref} className="font-semibold text-[#0a6644] underline underline-offset-2">Im Admin bearbeiten</Link>
                {t.page && <a href={t.page} target="_blank" rel="noreferrer" className="font-semibold text-[#0a6644] underline underline-offset-2">Seite ansehen</a>}
                <span className="text-[#5f5c56]">Anleitung: <code>{t.doc}</code></span>
              </p>
              {cmp && (cmp.ready ? (
                <Banner tone="info">Vorher/nachher (seit {cmp.before.date}): Klicks {cmp.before.clicks} → {cmp.after.clicks}, Impressionen {cmp.before.impressions} → {cmp.after.impressions}, Position {pos(cmp.before.position)} → {pos(cmp.after.position)}, organischer Umsatz {formatPrice(cmp.before.revenue)} → {formatPrice(cmp.after.revenue)}. Zeiträume gleich lang vergleichen.</Banner>
              ) : (
                <Muted>Erledigt am {cmp.before.date} – Vorher/nachher-Vergleich in {cmp.daysLeft} Tagen.</Muted>
              ))}
              <form action={setSeoTaskStatusAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="score" value={t.score} />
                <input type="hidden" name="clicks" value={fig.clicks} />
                <input type="hidden" name="impressions" value={fig.impressions} />
                <input type="hidden" name="position" value={fig.position} />
                <input type="hidden" name="revenue" value={fig.revenue} />
                <input type="hidden" name="days" value={d.cmp!.days} />
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#4f4c47]">Status
                  <select name="status" defaultValue={t.status} className={cn(inputCls, "h-9 w-40")}>
                    {(Object.keys(STATUS_LABEL) as SeoTask["status"][]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </select>
                </label>
                <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-[12px] font-semibold text-[#4f4c47]">Notiz
                  <input name="note" defaultValue={t.note ?? ""} maxLength={500} className={cn(inputCls, "h-9")} />
                </label>
                <button className={btn}>Speichern</button>
              </form>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ---------------- Suchanfragen ---------------- */

function StatCells({ s, prev }: { s: QueryStats | null; prev?: QueryStats | null }) {
  return (
    <>
      <Td className="text-right tabular-nums">{s ? pos(s.position) : "–"}{s && prev ? <Delta cur={-s.position} prev={-prev.position} /> : null}</Td>
      <Td className="text-right tabular-nums">{s ? num(s.impressions) : "–"}</Td>
      <Td className="text-right tabular-nums">{s ? num(s.clicks) : "–"}</Td>
      <Td className="text-right tabular-nums">{s ? pct(s.ctr) : "–"}</Td>
    </>
  );
}

function ChangeTable({ rows, empty }: { rows: RankingChange[]; empty: string }) {
  if (!rows.length) return <Muted>{empty}</Muted>;
  return (
    <Table>
      <thead><tr><Th>Suchanfrage</Th><Th className="text-right">Position jetzt</Th><Th className="text-right">vorher</Th><Th className="text-right">Impr. jetzt</Th><Th className="text-right">vorher</Th><Th className="text-right">Klicks</Th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.query}><Td>{r.query}</Td><Td className="text-right tabular-nums">{pos(r.current?.position)}</Td><Td className="text-right tabular-nums">{pos(r.previous?.position)}</Td>
            <Td className="text-right tabular-nums">{num(r.current?.impressions ?? 0)}</Td><Td className="text-right tabular-nums">{num(r.previous?.impressions ?? 0)}</Td><Td className="text-right tabular-nums">{num(r.current?.clicks ?? 0)}</Td></tr>
        ))}
      </tbody>
    </Table>
  );
}

export function QueriesTab({ d }: { d: D }) {
  const all = d.cmp ? [...d.cmp.current.queries.entries()].sort((a, b) => b[1].impressions - a[1].impressions).slice(0, 150) : [];
  return (
    <div className="space-y-6">
      <Card title="Beobachtete Keywords" icon={Target} description="Ziel-URL laut docs/seo/KEYWORD-MAPPING.md. Inhaber-Werte = Stichtag aus Search Console (Durchschnittsposition ohne Seiten-Dimension). Erwartete CTR = Annahme/eigene Kurve.">
        <Table>
          <thead><tr><Th>Suchanfrage</Th><Th>Ziel-URL</Th><Th>Rankende URL</Th><Th className="text-right">Inhaber</Th><Th className="text-right">Position</Th><Th className="text-right">Impr.</Th><Th className="text-right">Klicks</Th><Th className="text-right">CTR</Th><Th className="text-right">erwartet</Th><Th /></tr></thead>
          <tbody>
            {d.tracking.map((r) => (
              <tr key={r.keyword.id}>
                <Td><span className="font-semibold">{r.keyword.query}</span> <Src>{r.keyword.locale.toUpperCase()}</Src> {r.keyword.source === "hypothese" && <Src>Hypothese</Src>}{r.keyword.note && <p className="mt-1 text-[12px] text-[#5f5c56]">{r.keyword.note}</p>}</Td>
                <Td className="font-mono text-[12.5px]">{r.keyword.targetPath ?? (r.keyword.newPageNeeded ? "neu nötig" : "–")}</Td>
                <Td className={cn("font-mono text-[12.5px]", r.mismatch && "text-[#b42318]")}>{r.rankingPage ?? (d.cmp?.current.queryPages ? "–" : "unbekannt")}{r.mismatch && " (≠ Ziel)"}</Td>
                <Td className="text-right tabular-nums">{r.ownerPosition ? <span title={`Inhaber ${r.ownerPosition.date}`}>{pos(r.ownerPosition.position)}</span> : "–"}</Td>
                <StatCells s={r.current} prev={r.previous} />
                <Td className="text-right tabular-nums">{pct(r.expectedCtr)}</Td>
                <Td><form action={removeSeoKeywordAction}><input type="hidden" name="id" value={r.keyword.id} /><button className={btnGhost} aria-label={`${r.keyword.query} nicht mehr beobachten`}>Entfernen</button></form></Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <form action={addSeoKeywordAction} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="Suchanfrage" className="lg:col-span-2"><input name="query" required maxLength={120} className={inputCls} /></Field>
          <Field label="Sprache"><select name="locale" defaultValue="de" className={inputCls}>{LOCALES.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}</select></Field>
          <Field label="Ziel-URL (Pfad)"><input name="targetPath" placeholder="/en/..." className={inputCls} /></Field>
          <Field label="Datenbasis"><select name="source" defaultValue="gsc" className={inputCls}><option value="gsc">Search Console</option><option value="owner">Inhaber</option><option value="hypothese">Hypothese</option></select></Field>
          <div className="flex items-end"><button className={btn}>Beobachten</button></div>
        </form>
      </Card>

      {!d.cmp ? <NoData /> : (
        <>
          {d.changes && (
            <div className="grid gap-6 xl:grid-cols-2">
              <Card title="Gewinner" description="Beide Zeiträume ≥ 10 Impressionen, nach Positionsgewinn.">{d.cmp.previous ? <ChangeTable rows={d.changes.winners} empty="Keine." /> : <Muted>Kein Vorzeitraum vorhanden (CSV: Vergleichs-Export oder zweiten Zeitraum importieren).</Muted>}</Card>
              <Card title="Verlierer" description="Beide Zeiträume ≥ 10 Impressionen, nach Positionsverlust.">{d.cmp.previous ? <ChangeTable rows={d.changes.losers} empty="Keine." /> : <Muted>Kein Vorzeitraum.</Muted>}</Card>
              <Card title="Neu" description="Im Vorzeitraum ohne Impressionen."><ChangeTable rows={d.changes.fresh} empty="Keine." /></Card>
              <Card title="Weg" description="Jetzt ohne Impressionen, vorher ≥ 10."><ChangeTable rows={d.changes.lost} empty="Keine." /></Card>
              <Card title="Marken-Nachfrage" description="Suchen nach Blumora bzw. der Altmarke bloomery – keine Score-Kandidaten."><ChangeTable rows={d.changes.brand} empty="Keine Marken-Suchen im Zeitraum." /></Card>
            </div>
          )}
          <Card title="Alle Suchanfragen" description={`Top 150 nach Impressionen · Quelle: ${sourceLabel(d)}. In CSV-Exporten fehlen anonymisierte Suchanfragen.`}>
            <Table>
              <thead><tr><Th>Suchanfrage</Th><Th className="text-right">Position</Th><Th className="text-right">Impr.</Th><Th className="text-right">Klicks</Th><Th className="text-right">CTR</Th></tr></thead>
              <tbody>{all.map(([q, m]) => <tr key={q}><Td>{q}</Td><StatCells s={{ clicks: m.clicks, impressions: m.impressions, ctr: ctrOf(m), position: avgPosition(m) }} /></tr>)}</tbody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}

/* ---------------- Quick Wins ---------------- */

export function QuickWinsTab({ d }: { d: D }) {
  if (!d.cmp) return <NoData />;
  const { minPosition, maxPosition, minImpressions } = d.cfg.quickWin;
  const rows = (list: D["candidates"]) => (
    <Table>
      <thead><tr><Th className="text-right">Score</Th><Th>Suchanfrage</Th><Th>Absicht</Th><Th>Seite</Th><Th className="text-right">Position</Th><Th className="text-right">Impr.</Th><Th className="text-right">CTR / erwartet</Th><Th>Aktion</Th></tr></thead>
      <tbody>
        {list.map((c) => (
          <tr key={c.query}>
            <Td className="text-right font-bold tabular-nums" ><span title={`ΔKlicks ${c.result.parts.deltaClicks.toFixed(1)} · Wert/Klick ${c.result.parts.value.toFixed(2)} · w ${c.result.parts.w} · f ${c.result.parts.f} · τ ${c.result.parts.tau.toFixed(2)} · λ ${c.result.parts.lambda} · κ ${c.result.parts.kappa.toFixed(2)} · Aufwand ${c.result.parts.effort}`}>{c.result.score}</span></Td>
            <Td>{c.query}</Td><Td className="text-[12.5px]">{c.intent}</Td>
            <Td className="font-mono text-[12.5px]">{c.page ?? "unbekannt"}</Td>
            <Td className="text-right tabular-nums">{pos(c.current.position)}</Td><Td className="text-right tabular-nums">{num(c.current.impressions)}</Td>
            <Td className="text-right tabular-nums">{pct(c.current.ctr)} / {pct(c.expected)}</Td>
            <Td className="text-[12.5px]">{c.action ? ACTION_LABELS[c.action] : "beobachten"}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
  return (
    <div className="space-y-6">
      <Card title={`Quick Wins: Position ${minPosition}–${maxPosition}, ≥ ${minImpressions} Impressionen`} icon={Gauge} description="Nach Score. Bausteine im Tooltip der Score-Zahl. Schwellen im Tab Daten einstellbar.">
        {d.quick.quickWins.length ? rows(d.quick.quickWins) : <Muted>Keine Suchanfrage im Fenster. Laut Inhaber-Stichtag 2026-12-03 lagen „flower delivery vienna austria“ (24,4) und „blumenabo wien“ (13,8) im Fenster – nach dem nächsten Import erscheinen sie hier mit Impressionen.</Muted>}
      </Card>
      <Card title={`Knapp dahinter (${maxPosition}–${maxPosition + 10})`} description="Nur zur Anzeige.">{d.quick.nearly.length ? rows(d.quick.nearly) : <Muted>Keine.</Muted>}</Card>
    </div>
  );
}

/* ---------------- Seiten ---------------- */

export function PagesTab({ d }: { d: D }) {
  if (!d.cmp) return <NoData />;
  return (
    <Card title="Landingpages" description="GSC-Kennzahlen je Seite und organische Bestellungen mit dieser Einstiegsseite (bezahlt, ohne Testzahlungen). „Umsatz pro Klick“ = Bestellungen pro Google-Klick, keine echte Conversion-Rate.">
      {!d.landing.length ? <Muted>Keine Seiten-Daten (Pages.csv importieren).</Muted> : (
        <Table>
          <thead><tr><Th>Seite</Th><Th>Typ</Th><Th className="text-right">Klicks</Th><Th className="text-right">Impr.</Th><Th className="text-right">CTR</Th><Th className="text-right">Position</Th><Th>Top-Suchanfragen</Th><Th className="text-right">Bestellungen</Th><Th className="text-right">Umsatz</Th><Th className="text-right">Rohertrag</Th><Th className="text-right">€/Klick</Th><Th>Sitemap</Th></tr></thead>
          <tbody>
            {d.landing.map((r) => (
              <tr key={r.path}>
                <Td className="font-mono text-[12.5px]">{r.path}</Td><Td className="text-[12.5px]">{r.locale.toUpperCase()} · {r.kind}</Td>
                <Td className="text-right tabular-nums">{num(r.clicks)}</Td><Td className="text-right tabular-nums">{num(r.impressions)}</Td>
                <Td className="text-right tabular-nums">{pct(r.ctr)}</Td><Td className="text-right tabular-nums">{pos(r.position)}</Td>
                <Td className="text-[12px]">{r.topQueries.length ? r.topQueries.map((q) => q.query).join(", ") : d.cmp!.current.queryPages ? "–" : "(nur mit Seiten-Export)"}</Td>
                <Td className="text-right tabular-nums">{r.orders}</Td><Td className="text-right tabular-nums">{formatPrice(r.revenue)}</Td><Td className="text-right tabular-nums">{formatPrice(r.profit)}</Td>
                <Td className="text-right tabular-nums">{r.revenuePerClick === null ? "–" : formatPrice(r.revenuePerClick)}</Td>
                <Td>{r.inSitemap === null ? "–" : r.inSitemap ? "ja" : <span className="font-semibold text-[#b42318]">nein</span>}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

/* ---------------- Kannibalisierung ---------------- */

export function CannibalTab({ d }: { d: D }) {
  if (!d.cmp) return <NoData />;
  if (!d.cannibal) {
    return (
      <Banner tone="info">
        Für Kannibalisierung braucht es die Kombination Suchanfrage × Seite. Der Standard-Export kennt sie nicht. Zwei Wege: (1) Search Console → Leistung →
        Filter „Seite = …“ → Suchanfragen exportieren und im Tab Daten mit Angabe der Seite importieren (z. B. für <code>/</code>, <code>/blumenversand-wien</code>, <code>/en</code>);
        (2) Looker Studio mit dem Search-Console-Connector (Tabelle Suchanfrage + Landingpage) als CSV. Mit der API kommt sie automatisch.
        Verdacht laut KEYWORD-MAPPING.md: „blumenversand wien“ → <code>/</code> und <code>/blumenversand-wien</code>.
      </Banner>
    );
  }
  return (
    <Card title="Suchanfragen mit mehreren eigenen URLs" description={`Je Seite ≥ ${Math.round(d.cfg.cannibalisation.minShare * 100)} % und ≥ ${d.cfg.cannibalisation.minImpressions} Impressionen. Sprachvarianten derselben Seite stehen als „hreflang prüfen“. Vorschlag: Ziel-URL des beobachteten Keywords, sonst meiste Klicks.${d.mode === "api" ? " Tageswechsel = wie oft die stärkste URL von einem Tag mit Daten zum nächsten wechselte (viele Wechsel = Google ist unentschieden)." : ""}`}>
      {!d.cannibal.length ? <Muted>Keine gefunden.</Muted> : (
        <Table>
          <thead><tr><Th>Suchanfrage</Th><Th>Art</Th><Th className="text-right">Impr.</Th><Th>Seiten (Anteil · Position · Klicks)</Th><Th>Primär (Vorschlag)</Th>{d.mode === "api" && <Th className="text-right">Tageswechsel</Th>}</tr></thead>
          <tbody>
            {d.cannibal.map((c) => (
              <tr key={c.query}>
                <Td>{c.query}</Td><Td className="text-[12.5px]">{c.kind === "hreflang" ? "hreflang prüfen" : "Kannibalisierung"}</Td>
                <Td className="text-right tabular-nums">{num(c.impressions)}</Td>
                <Td className="text-[12.5px]">{c.pages.map((p) => <div key={p.path}><code>{p.path}</code> · {Math.round(p.share * 100)} % · {pos(p.position)} · {p.clicks}</div>)}</Td>
                <Td className="font-mono text-[12.5px]">{c.primary}</Td>
                {d.mode === "api" && (
                  <Td className="text-right tabular-nums text-[12.5px]">
                    {c.flips ? `${c.flips.switches} an ${c.flips.days} Tagen` : "–"}
                  </Td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

/* ---------------- Länder ---------------- */

export function CountriesTab({ d }: { d: D }) {
  if (!d.cmp || !d.countries) return <NoData />;
  const locales = [...new Set(d.countries.rows.flatMap((r) => Object.keys(r.byLocale)))].sort((a, b) => (a === "de" ? -1 : b === "de" ? 1 : a < b ? -1 : 1));
  return (
    <div className="space-y-6">
      {d.countries.hints.map((h, i) => <Banner key={i} tone="warn">{h.text}</Banner>)}
      <Card title="Länder × Shop-Sprache" description={d.countries.combined ? "Impressionen je Land auf Seiten der jeweiligen Sprachversion (API)." : "CSV: nur Länder-Summen – die Zuordnung zur Sprachversion braucht die API (Land × Seite)."}>
        <Table>
          <thead><tr><Th>Land</Th><Th className="text-right">Impr.</Th><Th className="text-right">Klicks</Th><Th className="text-right">Position</Th>{locales.map((l) => <Th key={l} className="text-right">{l.toUpperCase()}</Th>)}</tr></thead>
          <tbody>
            {d.countries.rows.slice(0, 60).map((r) => (
              <tr key={r.country}>
                <Td className="font-semibold">{r.country}</Td><Td className="text-right tabular-nums">{num(r.impressions)}</Td><Td className="text-right tabular-nums">{num(r.clicks)}</Td><Td className="text-right tabular-nums">{pos(r.position)}</Td>
                {locales.map((l) => <Td key={l} className="text-right tabular-nums">{r.byLocale[l] ? `${num(r.byLocale[l].impressions)} / ${num(r.byLocale[l].clicks)}` : ""}</Td>)}
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <Card title="Organischer Umsatz je Bestell-Sprache" description="Bezahlte organische Bestellungen im Zeitraum, nach Shop-Sprache der Bestellung.">
        {!d.organic.current.byLocale.size ? <Muted>Keine organischen Bestellungen im Zeitraum.</Muted> : (
          <Table>
            <thead><tr><Th>Sprache</Th><Th className="text-right">Bestellungen</Th><Th className="text-right">Umsatz</Th></tr></thead>
            <tbody>{[...d.organic.current.byLocale.entries()].sort((a, b) => b[1].revenue - a[1].revenue).map(([l, b]) => <tr key={l}><Td>{l.toUpperCase()}</Td><Td className="text-right tabular-nums">{b.orders}</Td><Td className="text-right tabular-nums">{formatPrice(b.revenue)}</Td></tr>)}</tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}

/* ---------------- Indexierung ---------------- */

export function IndexingTab({ d }: { d: D }) {
  const ix = d.indexing;
  const latest = ix.snapshots[0];
  return (
    <div className="space-y-6">
      <Muted>Ohne Index-API: Sitemap (indexierbare URLs, gleiches Gate wie robots-Meta) gegen Seiten mit Impressionen im Wertzeitraum. „Ohne Impressionen“ heißt nicht sicher „nicht indexiert“ – nur unsichtbar. Ziel ist Umsatz, nicht die Zahl indexierter URLs.</Muted>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="In der Sitemap" value={num(ix.sitemap)} icon={Eye} accent="sky" />
        <Stat label="Mit Impressionen" value={num(ix.both)} icon={MousePointerClick} accent="emerald" hint="Sitemap ∩ sichtbar" />
        <Stat label="Ohne Impressionen" value={num(ix.sitemapOnly)} icon={AlertTriangle} accent="amber" hint="unklar: nicht indexiert oder ohne Sichtbarkeit" />
        <Stat label="Sichtbar, nicht in Sitemap" value={num(ix.gscOnlyCount)} icon={Target} accent="rose" hint={ix.legacy ? `+ ${ix.legacy} Altdomain-URLs` : undefined} />
      </div>
      <Card title="Sprache × Seitentyp" description="Anzahl in der Sitemap und davon mit Impressionen.">
        <Table>
          <thead><tr><Th>Sprache</Th><Th>Seitentyp</Th><Th className="text-right">Sitemap</Th><Th className="text-right">mit Impressionen</Th><Th className="text-right">Anteil</Th></tr></thead>
          <tbody>{ix.cells.map((c) => <tr key={`${c.locale}-${c.kind}`}><Td>{c.locale.toUpperCase()}</Td><Td>{c.kind}</Td><Td className="text-right tabular-nums">{c.sitemap}</Td><Td className="text-right tabular-nums">{c.withImpressions}</Td><Td className="text-right tabular-nums">{pct(c.sitemap ? c.withImpressions / c.sitemap : 0)}</Td></tr>)}</tbody>
        </Table>
      </Card>
      {ix.gscOnly.length > 0 && (
        <Card title="Sichtbar, aber nicht in der Sitemap" description="Seiten mit Impressionen, die die Sitemap nicht listet (noindex durch das Gate, alte URLs, Weiterleitungen …).">
          <Table>
            <thead><tr><Th>Seite</Th><Th className="text-right">Impr.</Th><Th className="text-right">Klicks</Th></tr></thead>
            <tbody>{ix.gscOnly.map((p) => <tr key={p.path}><Td className="font-mono text-[12.5px]">{p.path}</Td><Td className="text-right tabular-nums">{num(p.impressions)}</Td><Td className="text-right tabular-nums">{num(p.clicks)}</Td></tr>)}</tbody>
          </Table>
        </Card>
      )}
      {d.meta.sitemaps?.length ? (
        <Card title="Sitemap-Status (Search Console API)" description="Eingereicht/Fehler/Warnungen laut API. Die Zahl „indexiert“ liefert die API nicht mehr.">
          <Table>
            <thead><tr><Th>Sitemap</Th><Th>Zuletzt gelesen</Th><Th className="text-right">Eingereicht</Th><Th className="text-right">Fehler</Th><Th className="text-right">Warnungen</Th></tr></thead>
            <tbody>{d.meta.sitemaps.map((s) => <tr key={s.path}><Td className="font-mono text-[12.5px]">{s.path}</Td><Td>{s.lastDownloaded ? formatDateTime(s.lastDownloaded) : "–"}{s.isPending ? " (ausstehend)" : ""}</Td><Td className="text-right tabular-nums">{num(s.submitted ?? 0)}</Td><Td className="text-right tabular-nums">{s.errors ?? 0}</Td><Td className="text-right tabular-nums">{s.warnings ?? 0}</Td></tr>)}</tbody>
          </Table>
        </Card>
      ) : null}
      {d.inspections.length > 0 && (
        <Card title="URL-Prüfung (Stichprobe)" description="Rotierend aus „in der Sitemap, ohne Impressionen“ (GSC_URL_INSPECTION_DAILY).">
          <Table>
            <thead><tr><Th>Seite</Th><Th>Geprüft</Th><Th>Ergebnis</Th><Th>Abdeckung</Th><Th>Letzter Crawl</Th><Th>Canonical</Th></tr></thead>
            <tbody>{d.inspections.map((i) => <tr key={i.path}><Td className="font-mono text-[12.5px]">{i.path}</Td><Td>{formatDateTime(i.at)}</Td><Td>{i.verdict ?? "–"}</Td><Td className="text-[12.5px]">{i.coverageState ?? "–"}</Td><Td>{i.lastCrawlTime ? formatDateTime(i.lastCrawlTime) : "–"}</Td><Td className="text-[12px]">{i.googleCanonical && i.userCanonical && i.googleCanonical !== i.userCanonical ? `Google wählt ${i.googleCanonical}` : "ok"}</Td></tr>)}</tbody>
          </Table>
        </Card>
      )}
      <Card title="Inhaber-Stichtagswerte (Search Console → Seiten / Leistung)" description="Momentaufnahmen mit Datum, Quelle Inhaber.">
        <Table>
          <thead><tr><Th>Datum</Th><Th className="text-right">Gefunden</Th><Th className="text-right">Indexiert</Th><Th className="text-right">Nicht indexiert</Th><Th className="text-right">Gefunden – nicht indexiert</Th><Th className="text-right">Impr.</Th><Th className="text-right">Klicks</Th><Th className="text-right">Ext. Links</Th></tr></thead>
          <tbody>
            {ix.snapshots.map((s) => (
              <tr key={s.id}><Td>{s.date}{s.note && <p className="text-[12px] text-[#5f5c56]">{s.note}</p>}</Td>
                {(["discovered", "indexed", "notIndexed", "discoveredNotIndexed", "impressions", "clicks", "externalLinks"] as const).map((k) => <Td key={k} className="text-right tabular-nums">{s.indexing?.[k] === undefined ? "–" : num(s.indexing[k]!)}</Td>)}
              </tr>
            ))}
          </tbody>
        </Table>
        <form action={saveSeoManualSnapshotAction} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Datum"><input type="date" name="date" required defaultValue={d.today} className={inputCls} /></Field>
          <Field label="Gefunden (Sitemap)"><input name="discovered" inputMode="numeric" defaultValue={latest?.indexing?.discovered ?? ""} className={inputCls} /></Field>
          <Field label="Indexiert"><input name="indexed" inputMode="numeric" className={inputCls} /></Field>
          <Field label="Nicht indexiert"><input name="notIndexed" inputMode="numeric" className={inputCls} /></Field>
          <Field label="Gefunden – zurzeit nicht indexiert"><input name="discoveredNotIndexed" inputMode="numeric" className={inputCls} /></Field>
          <Field label="Impressionen"><input name="impressions" inputMode="numeric" className={inputCls} /></Field>
          <Field label="Klicks"><input name="clicks" inputMode="numeric" className={inputCls} /></Field>
          <Field label="Externe Links"><input name="externalLinks" inputMode="numeric" className={inputCls} /></Field>
          <Field label="Positionen (eine je Zeile: Suchanfrage = 12,3)" className="sm:col-span-2"><textarea name="positions" rows={3} className={cn(inputCls, "h-auto py-2")} /></Field>
          <Field label="Notiz" className="sm:col-span-2"><input name="note" maxLength={300} className={inputCls} /></Field>
          <div><button className={btn}>Stichtag speichern</button></div>
        </form>
      </Card>
    </div>
  );
}

/* ---------------- Umsatz ---------------- */

export function RevenueTab({ d }: { d: D }) {
  const { current: c, previous: p } = d.organic;
  const clicks = d.cmp?.current.totals.clicks ?? 0;
  const basis = { rohertrag: "Rohertrag (vollständige Kosten)", "umsatz-marge": "Rohertrag teils geschätzt (Umsatz × Marge des Zeitraums)", umsatz: "Umsatz (keine Kosten hinterlegt)" }[c.profitBasis];
  return (
    <div className="space-y-6">
      {d.adsWarning && (
        <Banner tone="warn">
          Seit dem Start der Google-Ads-Kampagne ({d.cfg.adsCampaignStart}) gibt es {d.adsWarning.googleOrders} Bestellung(en) mit Kanal „Google (organisch)“, aber keine mit „Google Ads“.
          Bitte im Google-Ads-Konto prüfen, ob Auto-Tagging (gclid) aktiv ist – sonst zählen Anzeigen-Klicks hier als organisch.
        </Banner>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Organische Bestellungen" value={c.orders} icon={BadgeEuro} hint={`Vorzeitraum ${p.orders} · ${c.from} – ${c.to}`} />
        <Stat label="Organischer Umsatz" value={formatPrice(c.revenue)} accent="sky" hint={`Vorzeitraum ${formatPrice(p.revenue)} · Anteil ${pct(c.totalRevenue ? c.revenue / c.totalRevenue : 0)}`} />
        <Stat label="Rohertrag" value={formatPrice(c.profit)} accent="violet" hint={basis} />
        <Stat label="Umsatz pro Google-Klick" value={clicks ? formatPrice(c.revenue / clicks) : "–"} accent="amber" hint={`${num(clicks)} GSC-Klicks · keine Conversion-Rate`} />
      </div>
      <Muted>
        Organisch = Kanal Google/Bing oder Verweis von anderen Suchmaschinen (DuckDuckGo, Ecosia, Yahoo, Yandex, Startpage, Qwant, Brave, Seznam …). Grenzen: Google Maps/Unternehmensprofil zählt als Google;
        Ads-Klicks ohne gclid würden als organisch zählen. Selbstauskunft „Google-Suche“: {c.foundViaGoogle}, „Google Maps“: {c.foundViaMaps}. Kanäle wie ChatGPT/Instagram stehen in{" "}
        <Link className="font-semibold text-[#0a6644] underline" href="/admin/analytics?tab=marketing">Analytics → Marketing</Link>; Bestellungen aus KI-Assistenten im Tab „KI & GEO“.
      </Muted>
      <Card title="Nach Einstiegsseite">
        {!c.byLanding.size ? <Muted>Keine organischen Bestellungen im Zeitraum.</Muted> : (
          <Table>
            <thead><tr><Th>Einstiegsseite</Th><Th className="text-right">Bestellungen</Th><Th className="text-right">Umsatz</Th><Th className="text-right">Rohertrag</Th><Th className="text-right">GSC-Klicks</Th></tr></thead>
            <tbody>{[...c.byLanding.entries()].sort((a, b) => b[1].revenue - a[1].revenue).map(([path, b]) => <tr key={path}><Td className="font-mono text-[12.5px]">{path}</Td><Td className="text-right tabular-nums">{b.orders}</Td><Td className="text-right tabular-nums">{formatPrice(b.revenue)}</Td><Td className="text-right tabular-nums">{formatPrice(b.profit)}</Td><Td className="text-right tabular-nums">{num(d.cmp?.current.pages.get(path)?.clicks ?? 0)}</Td></tr>)}</tbody>
          </Table>
        )}
        {c.orderIds.length > 0 && <p className="mt-3 text-[12.5px] text-[#5f5c56]">Bestellungen: {c.orderIds.slice(0, 30).map((id, i) => <span key={id}>{i ? ", " : ""}<Link className="underline" href={`/admin/bestellungen/${id}`}>{id}</Link></span>)}</p>}
      </Card>
    </div>
  );
}

/* ---------------- Daten ---------------- */

export function DataTab({ d }: { d: D }) {
  const cfg = d.cfg;
  return (
    <div className="space-y-6">
      <Card title="Datenquelle" description="API-Modus, sobald GSC_SERVICE_ACCOUNT_JSON und GSC_SITE_URL gesetzt sind und ein Sync gelaufen ist; sonst CSV-Importe. Search-Console-Daten sind in US-Pazifikzeit, Bestellungen in Wiener Zeit.">
        <div className="space-y-3 text-[13.5px]">
          <p>Aktiv: <strong>{sourceLabel(d)}</strong> · API {d.apiConfigured ? "eingerichtet" : "nicht eingerichtet"}{d.meta.lastSyncAt ? ` · letzter Sync ${formatDateTime(d.meta.lastSyncAt)}` : ""}{d.meta.lastFinalDate ? ` · letzter finaler Tag ${d.meta.lastFinalDate}` : ""}{d.meta.backfillCursor ? ` · Backfill ${d.meta.backfillDone ? "fertig" : `bei ${d.meta.backfillCursor}`}` : ""}</p>
          {d.meta.lastError && <Banner tone="error">Letzter Sync-Fehler {formatDateTime(d.meta.lastError.at)}: {String(d.meta.lastError.status)} bei {d.meta.lastError.path}. Bei 401/403 die client_email des Service-Accounts in Search Console als Nutzer hinzufügen.</Banner>}
          {d.apiConfigured && <form action={runSeoSyncAction}><button className={btn}>Jetzt synchronisieren</button></form>}
        </div>
      </Card>

      <Card title="CSV-Import (Search Console → Leistung → Exportieren)" description="ZIP entpacken und die CSV-Dateien gemeinsam hochladen (Queries, Pages, Countries, Devices, Dates, Filters). Max. 5 MB. Zeitraum kommt aus Dates.csv, sonst „von/bis“. Vergleichs-Export ergibt zwei Zeiträume. Gleicher Zeitraum = Tabellen werden ergänzt/ersetzt.">
        <form action="/admin/seo/import" method="post" encType="multipart/form-data" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Dateien (.csv)" className="sm:col-span-2 lg:col-span-4"><input type="file" name="files" multiple required accept=".csv,.tsv,.txt,text/csv" className="text-[13px]" /></Field>
          <Field label="von (ohne Dates.csv)"><input type="date" name="from" className={inputCls} /></Field>
          <Field label="bis"><input type="date" name="to" className={inputCls} /></Field>
          <Field label="Vergleich: von" hint="nur beim Vergleichs-Export ohne Dates.csv"><input type="date" name="previousFrom" className={inputCls} /></Field>
          <Field label="Vergleich: bis"><input type="date" name="previousTo" className={inputCls} /></Field>
          <Field label="Export gefiltert auf Seite (optional)" hint="z. B. /blumenversand-wien – dann werden die Suchanfragen dieser Seite zugeordnet (Kannibalisierung)" className="sm:col-span-2"><input name="page" placeholder="/blumenversand-wien" className={inputCls} /></Field>
          <div className="flex items-end"><button className={btn}>Importieren</button></div>
        </form>
        {d.imports.length > 0 && (
          <div className="mt-5">
            <Table>
              <thead><tr><Th>Zeitraum</Th><Th>Importiert</Th><Th>Tabellen</Th><Th>Filter</Th><Th /></tr></thead>
              <tbody>
                {d.imports.map((i) => (
                  <tr key={i.id}>
                    <Td className="whitespace-nowrap">{i.from} – {i.to}{i.compareOf ? " (Vergleich)" : ""}</Td>
                    <Td>{formatDateTime(i.importedAt)}</Td>
                    <Td className="text-[12.5px]">Suchanfragen {i.counts.queries} · Seiten {i.counts.pages} · Länder {i.counts.countries} · Geräte {i.counts.devices} · Tage {i.counts.dates} · Suchanfrage×Seite {i.counts.queryPages}</Td>
                    <Td className="text-[12px]">{i.filters.map(([k, v]) => `${k}: ${v}`).join(", ") || "–"}</Td>
                    <Td><form action={deleteSeoImportAction}><input type="hidden" name="id" value={i.id} /><button className={btnGhost}>Löschen</button></form></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>

      <Card title="Erwartete CTR je Position" description="Startwerte sind eine ANNAHME (kein gemessener Branchenwert). Mit eigenen Nicht-Marken-Daten verschiebt sich jeder Eimer: (Klicks + k·Annahme) / (Impressionen + k), danach monoton fallend.">
        <Table>
          <thead><tr><Th>Position</Th><Th className="text-right">Annahme</Th><Th className="text-right">Impr.</Th><Th className="text-right">Klicks</Th><Th className="text-right">verwendet</Th></tr></thead>
          <tbody>{d.curve.rows.map((r) => <tr key={r.label}><Td>{r.label}</Td><Td className="text-right tabular-nums">{pct(r.prior)}</Td><Td className="text-right tabular-nums">{num(r.impressions)}</Td><Td className="text-right tabular-nums">{num(r.clicks)}</Td><Td className="text-right tabular-nums">{pct(r.expected)}</Td></tr>)}</tbody>
        </Table>
      </Card>

      <Card title="Einstellungen" description="Gespeichert als SEO-Laufzeitdaten (keine Inhalte, keine Live-Änderung).">
        <form action={saveSeoConfigAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Marke (kommagetrennt)"><input name="brandTerms" defaultValue={cfg.brandTerms.join(", ")} className={inputCls} /></Field>
          <Field label="Altmarke"><input name="legacyBrandTerms" defaultValue={cfg.legacyBrandTerms.join(", ")} className={inputCls} /></Field>
          <Field label="Mitbewerber-Marken" hint="nur zum Herausfiltern"><input name="competitorTerms" defaultValue={cfg.competitorTerms.join(", ")} className={inputCls} /></Field>
          <Field label="Quick Win: Position von"><input name="qwMin" defaultValue={cfg.quickWin.minPosition} className={inputCls} /></Field>
          <Field label="Quick Win: Position bis"><input name="qwMax" defaultValue={cfg.quickWin.maxPosition} className={inputCls} /></Field>
          <Field label="Quick Win: min. Impressionen"><input name="qwImpr" defaultValue={cfg.quickWin.minImpressions} className={inputCls} /></Field>
          <Field label="Kannibalisierung: min. Anteil %"><input name="cnShare" defaultValue={Math.round(cfg.cannibalisation.minShare * 100)} className={inputCls} /></Field>
          <Field label="Kannibalisierung: min. Impressionen"><input name="cnImpr" defaultValue={cfg.cannibalisation.minImpressions} className={inputCls} /></Field>
          <Field label="Wertbasis"><select name="basis" defaultValue={cfg.useGrossProfit ? "rohertrag" : "umsatz"} className={inputCls}><option value="rohertrag">Rohertrag</option><option value="umsatz">Umsatz</option></select></Field>
          <Field label="CTR-Annahme (Position = CTR; …)" className="sm:col-span-2 lg:col-span-3"><input name="ctrPrior" defaultValue={cfg.ctrPrior.map(([p, c]) => `${p}=${c}`).join("; ")} className={inputCls} /></Field>
          <div className="flex items-end gap-2"><button className={btn}>Speichern</button></div>
        </form>
        <form action={resetSeoConfigAction} className="mt-3"><button className={btnGhost}>Auf Standard zurücksetzen</button></form>
      </Card>
    </div>
  );
}

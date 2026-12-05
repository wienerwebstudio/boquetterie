import Link from "next/link";
import { AlertTriangle, Bot, CheckCircle2, CircleAlert, CircleHelp, ExternalLink, Info, Languages, MinusCircle, XCircle } from "lucide-react";
import { loadGeoReport } from "@/lib/geo/audit-data";
import { BUYING_QUESTIONS, type GeoLevel, type MatrixCell } from "@/lib/geo/audit";
import { LOCALE_INFO, type Locale } from "@/i18n/config";
import { cn, formatDateTime, formatPrice } from "@/lib/format";
import { Banner, Card, Stat, Table, Td, Th } from "@/components/admin/controls";

const LEVEL: Record<GeoLevel, { label: string; cls: string; icon: typeof XCircle }> = {
  error: { label: "Fehler", cls: "bg-[#fde8e8] text-[#9b1c1c]", icon: XCircle },
  warning: { label: "Warnung", cls: "bg-[#fff4de] text-[#8a5300]", icon: AlertTriangle },
  info: { label: "Hinweis", cls: "bg-[#e4f1fd] text-[#175c9c]", icon: Info },
};

const CELL: Record<MatrixCell, { label: string; cls: string; icon: typeof CheckCircle2 }> = {
  ok: { label: "beantwortet", cls: "text-[#0a6644]", icon: CheckCircle2 },
  missing: { label: "fehlt", cls: "text-[#9b1c1c]", icon: MinusCircle },
  untranslated: { label: "unübersetzt", cls: "text-[#8a5300]", icon: CircleHelp },
  conflict: { label: "widersprüchlich", cls: "text-[#9b1c1c]", icon: CircleAlert },
};

/**
 * GEO report (docs/seo/GEO.md §8): crawler access, /llms.txt and facts in all languages compared with
 * the live settings, buying questions per language, paid orders from AI assistants. Tab "ki" of
 * /admin/seo (Server Component, admin only).
 */
export async function GeoReport() {
  const report = await loadGeoReport();
  const { counts, findings, matrix, aiChannels } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[14px] leading-relaxed text-[#5f5c56]">Prüft, ob KI-Suchen (ChatGPT, Perplexity, Copilot, Claude, Gemini) den Shop lesen dürfen und ob alle Sprachen und /llms.txt dieselben, aktuellen Fakten nennen wie die Einstellungen. Keine Schätzwerte – nur prüfbare Fakten.</p>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d9] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0a6644]">/llms.txt <ExternalLink className="size-3.5" aria-hidden /></a>
          <a href="/llms-full.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d9] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0a6644]">/llms-full.txt <ExternalLink className="size-3.5" aria-hidden /></a>
          <a href="/robots.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d9] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0a6644]">/robots.txt <ExternalLink className="size-3.5" aria-hidden /></a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Fehler" value={counts.error} accent="rose" icon={XCircle} hint="Falsche oder fehlende Fakten" />
        <Stat label="Warnungen" value={counts.warning} accent="amber" icon={AlertTriangle} hint="Bitte prüfen – kann Absicht sein" />
        <Stat label="Hinweise" value={counts.info} accent="sky" icon={Info} hint={`Erzeugt ${formatDateTime(report.generatedAt)}`} />
      </div>

      {counts.error === 0 && counts.warning === 0 && <Banner tone="success">Keine Widersprüche gefunden.</Banner>}

      <Card title="Befunde" description="Sortiert nach Schwere. Prüf-IDs wie in docs/seo/GEO.md §8.2.">
        {findings.length === 0 ? (
          <p className="text-[14px] text-[#5f5c56]">Keine Befunde.</p>
        ) : (
          <Table>
            <thead>
              <tr><Th>Stufe</Th><Th>Prüfung</Th><Th>Sprache</Th><Th>Quelle</Th><Th>Befund</Th></tr>
            </thead>
            <tbody>
              {findings.map((f, i) => {
                const lv = LEVEL[f.level];
                const Icon = lv.icon;
                return (
                  <tr key={`${f.id}-${i}`}>
                    <Td><span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", lv.cls)}><Icon className="size-3.5" aria-hidden />{lv.label}</span></Td>
                    <Td className="font-mono text-[12.5px]">{f.id}</Td>
                    <Td>{f.locale ? f.locale.toUpperCase() : "–"}</Td>
                    <Td className="text-[13px]">{f.href ? <Link href={f.href} className="text-[#0a6644] underline underline-offset-2">{f.source}</Link> : f.source}</Td>
                    <Td className="text-[13px]">
                      <p>{f.message}</p>
                      {f.found && <p className="mt-1 text-[#5f5c56]"><span className="font-semibold">Gefunden:</span> {f.found}</p>}
                      {f.expected && <p className="text-[#5f5c56]"><span className="font-semibold">Erwartet:</span> {f.expected}</p>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <Card title="Kauf-Fragen pro Sprache" icon={Languages} description="Beantwortet die FAQ jeder Sprache die wichtigsten Kauf-Fragen – übersetzt und ohne Widerspruch zu den Einstellungen?">
        <Table>
          <thead>
            <tr><Th>Sprache</Th>{BUYING_QUESTIONS.map((q) => <Th key={q.id}>{q.label}</Th>)}</tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.locale}>
                <Td className="whitespace-nowrap font-semibold">{LOCALE_INFO[row.locale as Locale]?.name ?? row.locale}</Td>
                {BUYING_QUESTIONS.map((q) => {
                  const c = CELL[row.cells[q.id]];
                  const Icon = c.icon;
                  return (
                    <Td key={q.id}><span className={cn("inline-flex items-center gap-1 text-[12.5px] font-semibold", c.cls)} title={c.label}><Icon className="size-4" aria-hidden />{c.label}</span></Td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card title="Bezahlte Bestellungen aus KI-Assistenten" icon={Bot} description="Aus den gespeicherten Bestellungen (Kanal beim ersten Besuch). Umami zählt nur Besuche mit Zustimmung – die Bestellungen hier sind vollständig, sofern der Kanal erkannt wurde.">
        <Table>
          <thead>
            <tr><Th>Kanal</Th><Th className="text-right">Bestellungen 30 Tage</Th><Th className="text-right">Umsatz 30 Tage</Th><Th className="text-right">Bestellungen 90 Tage</Th><Th className="text-right">Umsatz 90 Tage</Th></tr>
          </thead>
          <tbody>
            {aiChannels.map((c) => (
              <tr key={c.key}>
                <Td className="font-semibold">{c.label}</Td>
                <Td className="text-right tabular-nums">{c.orders30}</Td>
                <Td className="text-right tabular-nums">{formatPrice(c.revenue30)}</Td>
                <Td className="text-right tabular-nums">{c.orders90}</Td>
                <Td className="text-right tabular-nums">{formatPrice(c.revenue90)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}

import Link from "next/link";
import { Banner, PageHeader } from "@/components/admin/controls";
import { cn } from "@/lib/format";
import { loadSeoModule, SEO_RANGES, type SeoRange } from "@/lib/seo/load";
import { GeoReport } from "@/components/admin/seo/geo-report";
import {
  CannibalTab, CountriesTab, DataTab, IndexingTab, PagesTab, QueriesTab, QuickWinsTab, RevenueTab, sourceLabel, TasksTab,
} from "@/components/admin/seo/tabs";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "aufgaben", label: "Aufgaben" },
  { id: "suchanfragen", label: "Suchanfragen" },
  { id: "quick-wins", label: "Quick Wins" },
  { id: "seiten", label: "Seiten" },
  { id: "kannibalisierung", label: "Kannibalisierung" },
  { id: "laender", label: "Länder & Sprachen" },
  { id: "indexierung", label: "Indexierung" },
  { id: "umsatz", label: "Organischer Umsatz" },
  { id: "daten", label: "Daten" },
  { id: "ki", label: "KI & GEO" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * SEO & KI (docs/SEO-DASHBOARD.md): Search Console data (API or CSV import), opportunity score,
 * prioritised task list, organic revenue per landing page, indexing overview – and the GEO report
 * as tab "ki". Read-only towards the live site and Google. Admin only (proxy + actions/route check).
 */
export default async function SeoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) ?? "";
  const tab: Tab = TABS.find((t) => t.id === one("tab"))?.id ?? "aufgaben";
  const range = (SEO_RANGES.find((r) => String(r) === one("range")) ?? 28) as SeoRange;
  const status = ["offen", "erledigt", "alle"].includes(one("status")) ? one("status") : "offen";
  const href = (t: Tab, r: SeoRange = range) => `/admin/seo?tab=${t}&range=${r}`;
  const ok = one("ok").slice(0, 600);
  const err = one("err").slice(0, 600);

  const d = tab === "ki" ? null : await loadSeoModule(range);

  return (
    <>
      <PageHeader
        title="SEO & KI"
        description={d
          ? `Quelle: ${sourceLabel(d)}. Ziel: profitable organische Bestellungen – nicht die Zahl indexierter URLs. Nichts hier ändert die Live-Seite.`
          : "GEO-Report: Lesbarkeit und Fakten für KI-Suchen."}
        actions={d?.mode === "api" ? (
          <nav aria-label="Zeitraum" className="flex flex-wrap gap-1.5">
            {SEO_RANGES.map((r) => (
              <Link key={r} href={href(tab, r)} aria-current={r === range ? "true" : undefined}
                className={cn("rounded-full border px-3 py-1 text-[13px] font-semibold", r === range ? "border-[#0f9466] bg-[#e2f6ec] text-[#0a6644]" : "border-[#e7e2d9] bg-white text-[#4f4c47] hover:border-[#0f9466]")}>
                {r} Tage
              </Link>
            ))}
          </nav>
        ) : undefined}
      />

      <nav aria-label="SEO-Bereiche" className="mb-6 flex flex-wrap gap-2 border-b border-[#e7e2d9] pb-3">
        {TABS.map((t) => (
          <Link key={t.id} href={href(t.id)} aria-current={t.id === tab ? "page" : undefined}
            className={cn("rounded-lg px-3.5 py-2 text-[14px] font-semibold", t.id === tab ? "bg-[#17301f] text-white" : "text-[#4f4c47] hover:bg-[#f1ede6]")}>
            {t.label}
          </Link>
        ))}
      </nav>

      {ok && <Banner tone="success" className="mb-5">{ok}</Banner>}
      {err && <Banner tone="error" className="mb-5">{err}</Banner>}
      {d?.mode === "csv" && tab !== "daten" && (
        <Banner tone="info" className="mb-5">
          CSV-Modus: Zeitraum = Export-Zeitraum ({d.cmp?.current.from} – {d.cmp?.current.to}){d.cmp?.previous ? `, verglichen mit ${d.cmp.previous.from} – ${d.cmp.previous.to}` : ", ohne Vorzeitraum"}.
          Für Tagesdaten und Suchanfrage × Seite die Search-Console-API einrichten (docs/SEO-DASHBOARD.md).
        </Banner>
      )}

      <div className="space-y-6" data-testid={`seo-${tab}`}>
        {tab === "ki" && <GeoReport />}
        {d && tab === "aufgaben" && <TasksTab d={d} status={status} />}
        {d && tab === "suchanfragen" && <QueriesTab d={d} />}
        {d && tab === "quick-wins" && <QuickWinsTab d={d} />}
        {d && tab === "seiten" && <PagesTab d={d} />}
        {d && tab === "kannibalisierung" && <CannibalTab d={d} />}
        {d && tab === "laender" && <CountriesTab d={d} />}
        {d && tab === "indexierung" && <IndexingTab d={d} />}
        {d && tab === "umsatz" && <RevenueTab d={d} />}
        {d && tab === "daten" && <DataTab d={d} />}
      </div>
    </>
  );
}

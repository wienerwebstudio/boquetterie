import Link from "next/link";
import { ChevronDown, Download, Filter, Search } from "lucide-react";
import type { Order, SiteSettings } from "@/types";
import { getOrders, getSettings } from "@/lib/cms";
import { formatDateShort, formatDateTime, formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Table, Td, Th, inputCls } from "@/components/admin/controls";
import { StatusBadge } from "@/components/admin/status-badge";
import { getLocalNow, isSelfDeliveryDay } from "@/lib/delivery";
import { customerName, isOpenOrder, isUnpaidOrder, orderLanguage, recipientName, statusLabel } from "@/components/admin/order-utils";
import { cn } from "@/lib/format";
import { listCheckoutDrafts } from "@/lib/checkout-drafts";
import { AbandonedCheckouts } from "@/components/admin/abandoned-checkouts";
import { ExpireStaleOrdersForm } from "@/components/admin/order-forms";
import { filterOrders } from "@/lib/orders-export";
import { orderCost } from "@/lib/order-metrics";
import { ORDER_VIEWS, isOrderView, ordersInView, viewCounts, type OrderView } from "@/lib/order-views";
import { DayBadge, PartnerChip } from "@/components/admin/order-card";

export const dynamic = "force-dynamic";

const VIEW_HINTS: Partial<Record<OrderView, string>> = {
  aktuell: "Bezahlte Bestellungen ab heute (plus überfällige der letzten 7 Tage), nach Liefertag sortiert.",
  heute: "Bezahlte Lieferungen von heute – unterwegs besser unter „Heute liefern“.",
  morgen: "Bezahlte Lieferungen von morgen.",
  kommende: "Bezahlt, Liefertag ab übermorgen – nach Liefertag gruppiert.",
  "ohne-partner": "Bezahlt, noch zu liefern, aber noch keinem Partner geschickt – bitte zuweisen.",
  "nicht-bestaetigt": "Auftrag ging an den Partner, er hat ihn noch nicht akzeptiert.",
  unbezahlt: "Zahlung abgebrochen oder offen – für diese Bestellungen nichts binden lassen.",
  alle: "Alle Bestellungen, neueste zuerst.",
};

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const [orders, settings, drafts] = await Promise.all([getOrders(), getSettings(), listCheckoutDrafts()]);
  const today = getLocalNow(settings.timezone).date;
  const abandoned = status === "abandoned";
  // Old links ("?status=unpaid") keep working; a search or status filter looks at all orders.
  const view: OrderView = isOrderView(sp.ansicht) ? sp.ansicht : status === "unpaid" ? "unbezahlt" : status || q ? "alle" : "aktuell";
  const counts = viewCounts(orders, today);

  const inView = ordersInView(orders, view, today);
  const filtered = status || q ? filterOrders(inView, { status: status === "unpaid" ? "" : status, q }, settings) : inView;
  if (view !== "alle" && view !== "unbezahlt") filtered.sort((a, b) => a.delivery.date.localeCompare(b.delivery.date) || (a.delivery.windowFrom ?? "99").localeCompare(b.delivery.windowFrom ?? "99"));
  const sum = filtered.reduce((s, o) => s + o.totals.total, 0);
  const byDate = view === "kommende" || view === "aktuell";

  return (
    <>
      <PageHeader
        title="Bestellungen"
        description={`${orders.length} gesamt · ${orders.filter((o) => isOpenOrder(o, settings)).length} offen (bezahlt) · ${orders.filter(isUnpaidOrder).length} nicht bezahlt · ${drafts.length} abgebrochene Kasse(n).`}
        actions={
          <details className="group relative">
            <summary className="inline-flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-md border border-[#dcd8d0] bg-white px-3 text-[13px] font-semibold text-[#1f3a2d] hover:border-[#0a6644] [&::-webkit-details-marker]:hidden">
              Mehr … <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="absolute left-0 z-20 mt-2 w-72 sm:left-auto sm:right-0 space-y-3 rounded-xl border border-[#e7e2d9] bg-white p-3 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.35)]">
              <ExportLinks status={status} q={q} />
              <ExpireStaleOrdersForm />
            </div>
          </details>
        }
      />

      <nav aria-label="Ansichten" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 text-[13px] sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
        {ORDER_VIEWS.map((v) => {
          const on = !abandoned && view === v.id;
          const alert = (v.id === "ohne-partner" || v.id === "nicht-bestaetigt") && counts[v.id] > 0;
          return (
            <Link key={v.id} href={v.id === "aktuell" ? "/admin/bestellungen?ansicht=aktuell" : `/admin/bestellungen?ansicht=${v.id}`} aria-current={on ? "page" : undefined}
              className={cn("shrink-0 whitespace-nowrap rounded-full border px-3 py-1 font-semibold", on ? "border-[#0a6644] bg-[#e2f6ec] text-[#0a6644]" : alert ? "border-[#f3b8b3] bg-[#fdecea] text-[#b42318]" : "border-[#dcd8d0] text-[#4f4c47] hover:border-[#0a6644]")}>
              {v.label}{v.id !== "alle" ? ` (${counts[v.id]})` : ""}
            </Link>
          );
        })}
        <Link href="/admin/bestellungen?status=abandoned" aria-current={abandoned ? "page" : undefined} className={cn("shrink-0 whitespace-nowrap rounded-full border px-3 py-1 font-semibold", abandoned ? "border-[#0a6644] bg-[#e2f6ec] text-[#0a6644]" : "border-[#dcd8d0] text-[#4f4c47] hover:border-[#0a6644]")}>Abgebrochene Kasse ({drafts.length})</Link>
      </nav>
      {!abandoned && VIEW_HINTS[view] && <p className="-mt-1 mb-4 text-[13px] text-[#5f5c56]">{VIEW_HINTS[view]}</p>}

      <details className="bl-card mb-5" data-accent="emerald" open={Boolean(q || (status && !abandoned && status !== "unpaid"))}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13px] font-semibold text-[#1f3a2d] [&::-webkit-details-marker]:hidden"><Search className="size-4" aria-hidden />Suchen & filtern</summary>
        <form method="get" className="flex flex-wrap items-end gap-3 border-t border-[#efebe4] p-4">
          <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
            <label htmlFor="q" className="text-[12px] font-semibold uppercase tracking-[0.07em] text-[#4f4c47]">Suche</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5f5c56]" aria-hidden />
              <input id="q" name="q" defaultValue={q} placeholder="Bestellnummer, Name, E-Mail, PLZ" className={cn(inputCls, "pl-9")} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="status" className="text-[12px] font-semibold uppercase tracking-[0.07em] text-[#4f4c47]">Status</label>
            <select id="status" name="status" defaultValue={status} className={cn(inputCls, "min-w-[200px] appearance-none")}>
              <option value="">Alle</option>
              <option value="open">Alle offenen (bezahlt)</option>
              <option value="unpaid">Nicht bezahlt</option>
              <option value="abandoned">Abgebrochene Kasse (ohne Bestellung)</option>
              {settings.orderStatuses.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </div>
          <Button type="submit" size="sm" icon={<Filter className="size-4" aria-hidden />} className="h-10">Filtern</Button>
          {(q || status) && <Button href="/admin/bestellungen" size="sm" variant="ghost" className="h-10 rounded-lg">Zurücksetzen</Button>}
        </form>
      </details>

      {abandoned ? (
        <AbandonedCheckouts drafts={q ? drafts.filter((d) => [d.contact?.firstName, d.contact?.lastName, d.contact?.email, d.contact?.phone, d.recipient?.zip, d.express?.postalCode].join(" ").toLowerCase().includes(q)) : drafts} />
      ) : filtered.length === 0 ? (
        <EmptyState>{orders.length === 0 ? "Noch keine Bestellungen vorhanden." : "Keine Bestellungen in dieser Ansicht."}</EmptyState>
      ) : (
        <>
          {/* Phone: cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((o, i) => (
              <div key={o.id}>
                {byDate && (i === 0 || filtered[i - 1].delivery.date !== o.delivery.date) && <DayHeading date={o.delivery.date} today={today} />}
                <OrderMobileCard order={o} today={today} settings={settings} />
              </div>
            ))}
            <p className="px-1 text-[13px] font-semibold text-[#4f4c47]">{filtered.length} Bestellung(en) · {formatPrice(sum)}</p>
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block">
            <Table>
              <thead>
                <tr>
                  <Th>Liefertag</Th><Th>Nr.</Th><Th>Empfänger:in</Th><Th>Partner</Th><Th>Status</Th><Th>Zahlung</Th><Th className="text-right">Budget</Th><Th className="text-right">Summe</Th><Th>Eingang</Th><Th>Kund:in</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className={cn(isUnpaidOrder(o) && "opacity-60")}>
                    <Td className="whitespace-nowrap"><DayBadge date={o.delivery.date} today={today} /><div className="mt-0.5 font-semibold">{formatDateShort(o.delivery.date)}</div>{o.delivery.windowLabel ? <div className="text-[12px] text-ink-soft">{o.delivery.windowLabel}</div> : null}{isSelfDeliveryDay(settings, o.delivery.date) ? <div className="mt-0.5 inline-flex rounded-full bg-[#dff5f4] px-2 py-0.5 text-[11.5px] font-semibold text-[#0c6467]">Selbst ausliefern</div> : null}</Td>
                    <Td className="whitespace-nowrap"><Link href={`/admin/bestellungen/${o.id}`} className="font-semibold text-[#0a6644] underline-offset-4 hover:underline">{o.id}</Link></Td>
                    <Td>{recipientName(o)}<div className="text-[12px] text-ink-soft">{o.recipient.zip} {o.recipient.city}</div></Td>
                    <Td className="whitespace-nowrap text-[13px]"><PartnerChip order={o} /></Td>
                    <Td><StatusBadge status={o.status} label={statusLabel(settings, o.status)} /></Td>
                    <Td className="whitespace-nowrap text-[13px]"><PaymentLabel order={o} /></Td>
                    <Td className="whitespace-nowrap text-right text-[13px] tabular-nums"><BudgetCell order={o} /></Td>
                    <Td className="whitespace-nowrap text-right font-semibold tabular-nums">{formatPrice(o.totals.total)}</Td>
                    <Td className="min-w-[96px] text-[13px] text-[#5f5c56]">{formatDateTime(o.createdAt)}</Td>
                    <Td>{customerName(o)}<div className="text-[12px] text-ink-soft">{o.customer.email}</div>{orderLanguage(o) ? <div className="text-[12px] text-ink-soft">auf {orderLanguage(o)}</div> : null}</Td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <Td className="whitespace-nowrap text-[13px] font-semibold text-[#4f4c47]">{filtered.length} Bestellung(en)</Td>
                  <Td /><Td /><Td /><Td /><Td /><Td />
                  <Td className="whitespace-nowrap text-right text-[15px] font-bold tabular-nums">{formatPrice(sum)}</Td>
                  <Td /><Td />
                </tr>
              </tfoot>
            </Table>
          </div>
        </>
      )}
    </>
  );
}

function PaymentLabel({ order: o }: { order: Order }) {
  return o.payment.status === "paid" ? <span className="inline-flex items-center gap-1.5 font-medium text-[#0a6644]"><span className="size-1.5 rounded-full bg-[#0f9466]" aria-hidden />Bezahlt</span>
    : o.payment.status === "refunded" ? <span className="inline-flex items-center gap-1.5 font-medium text-[#4a5160]"><span className="size-1.5 rounded-full bg-[#9aa1ad]" aria-hidden />Erstattet</span>
      : <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecea] px-2 py-0.5 font-semibold text-[#b42318]"><span className="size-1.5 rounded-full bg-[#c0392b]" aria-hidden />Nicht bezahlt</span>;
}

function BudgetCell({ order }: { order: Order }) {
  const b = orderCost(order);
  return b.complete ? <span className="font-semibold text-[#8a5300]">{formatPrice(b.cost)}</span> : <span className="inline-flex rounded-full bg-[#fdecea] px-2 py-0.5 font-semibold text-[#b42318]">{b.cost > 0 ? `${formatPrice(b.cost)} + ?` : "fehlt"}</span>;
}

function DayHeading({ date, today }: { date: string; today: string }) {
  return <h2 className="mb-2 mt-4 flex items-center gap-2 px-1 text-[13px] font-semibold uppercase tracking-[0.07em] text-[#4f4c47]"><DayBadge date={date} today={today} />{formatDateShort(date)}</h2>;
}

function OrderMobileCard({ order: o, today, settings }: { order: Order; today: string; settings: Pick<SiteSettings, "orderStatuses"> }) {
  return (
    <Link href={`/admin/bestellungen/${o.id}`} className={cn("bl-card block space-y-2 p-4", isUnpaidOrder(o) && "opacity-60")} data-testid="order-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex flex-wrap items-center gap-1.5 text-[14px] font-semibold"><DayBadge date={o.delivery.date} today={today} />{formatDateShort(o.delivery.date)}{o.delivery.windowLabel ? <span className="font-normal text-ink-muted">· {o.delivery.windowLabel}</span> : null}</p>
          <p className="mt-1 text-[14px]">{recipientName(o)} <span className="text-ink-muted">· {o.recipient.zip}</span></p>
        </div>
        <StatusBadge status={o.status} label={statusLabel(settings, o.status)} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="font-semibold text-[#0a6644]">{o.id}</span>
        <PartnerChip order={o} />
        {o.payment.status !== "paid" && <PaymentLabel order={o} />}
        <span className="ms-auto font-semibold tabular-nums">{formatPrice(o.totals.total)}</span>
      </div>
    </Link>
  );
}

/** Downloads with all data – same filter and search as the list. */
function ExportLinks({ status, q }: { status: string; q: string }) {
  const qs = (format: string) => {
    const p = new URLSearchParams({ format });
    if (status && status !== "abandoned") p.set("status", status);
    if (q) p.set("q", q);
    return `/admin/bestellungen/export?${p.toString()}`;
  };
  const cls = "inline-flex h-9 items-center gap-1.5 rounded-md border border-[#dcd8d0] bg-white px-3 text-[13px] font-semibold text-[#1f3a2d] hover:border-[#0a6644]";
  return (
    <div role="group" aria-label="Export" className="flex flex-wrap gap-2">
      <a href={qs("orders")} className={cls} download><Download className="size-4" aria-hidden /> Export Bestellungen (CSV)</a>
      <a href={qs("lines")} className={cls} download><Download className="size-4" aria-hidden /> Positionen (CSV)</a>
      <a href={qs("json")} className={cls} download><Download className="size-4" aria-hidden /> Alles (JSON)</a>
    </div>
  );
}

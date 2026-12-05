import Link from "next/link";
import { getOrders, getSettings } from "@/lib/cms";
import { getLocalNow } from "@/lib/delivery";
import { formatDateLong, cn } from "@/lib/format";
import { needsPartner, awaitingConfirmation, ordersInView, shiftDay } from "@/lib/order-views";
import { Banner, EmptyState, PageHeader } from "@/components/admin/controls";
import { DeliveryCard } from "@/components/admin/order-card";

export const dynamic = "force-dynamic";

/** Heute liefern / Morgen: paid deliveries of one day as cards, sorted by time window – for on the road. */
export default async function DeliveriesPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await searchParams;
  const tomorrow = tag === "morgen";
  const [orders, settings] = await Promise.all([getOrders(), getSettings()]);
  const today = getLocalNow(settings.timezone).date;
  const day = tomorrow ? shiftDay(today, 1) : today;
  const list = ordersInView(orders, tomorrow ? "morgen" : "heute", today);
  const open = list.filter((o) => !["delivered", "undeliverable", "cancelled"].includes(o.status));
  const noPartner = list.filter(needsPartner).length;
  const unconfirmed = list.filter(awaitingConfirmation).length;

  return (
    <>
      <PageHeader
        title={tomorrow ? "Morgen liefern" : "Heute liefern"}
        description={`${formatDateLong(day)} · ${open.length} offen${list.length > open.length ? `, ${list.length - open.length} erledigt` : ""}. Nur bezahlte Bestellungen, sortiert nach Zeitfenster.`}
        actions={
          <nav aria-label="Tag" className="flex gap-1.5">
            {[{ href: "/admin/lieferungen", label: "Heute", on: !tomorrow }, { href: "/admin/lieferungen?tag=morgen", label: "Morgen", on: tomorrow }].map((t) => (
              <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined} className={cn("rounded-full border px-3 py-1 text-[13px] font-semibold", t.on ? "border-[#0f9466] bg-[#e2f6ec] text-[#0a6644]" : "border-[#e7e2d9] bg-white text-[#4f4c47]")}>{t.label}</Link>
            ))}
            <Link href="/admin/bestellungen?ansicht=kommende" className="rounded-full border border-[#e7e2d9] bg-white px-3 py-1 text-[13px] font-semibold text-[#4f4c47]">Kommende</Link>
          </nav>
        }
      />
      {(noPartner > 0 || unconfirmed > 0) && (
        <Banner tone="warn" className="mb-4">
          {noPartner > 0 && <><strong>{noPartner} ohne Partner</strong> – bitte zuweisen. </>}
          {unconfirmed > 0 && <><strong>{unconfirmed} vom Partner noch nicht bestätigt.</strong></>}
        </Banner>
      )}
      {list.length === 0 ? (
        <EmptyState>{tomorrow ? "Morgen sind keine Lieferungen geplant." : "Heute sind keine Lieferungen geplant."}</EmptyState>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {list.map((o) => <DeliveryCard key={o.id} order={o} today={today} settings={settings} />)}
        </div>
      )}
    </>
  );
}

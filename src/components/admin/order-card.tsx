import Link from "next/link";
import { MapPin, Phone, Zap } from "lucide-react";
import type { Order, SiteSettings } from "@/types";
import { formatDateShort, formatPrice, cn } from "@/lib/format";
import { effectivePartner } from "@/lib/partners";
import { relativeDay } from "@/lib/order-views";
import { StatusBadge } from "@/components/admin/status-badge";
import { QuickStatusButtons } from "@/components/admin/order-forms";
import { recipientName, statusLabel } from "@/components/admin/order-utils";

const DONE = ["delivered", "undeliverable", "cancelled"];

export function mapsUrl(o: Pick<Order, "recipient">) {
  const r = o.recipient;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.street} ${r.houseNumber}, ${r.zip} ${r.city}`)}`;
}

function DayBadge({ date, today }: { date: string; today: string }) {
  const rel = relativeDay(date, today);
  const tone = rel === "Heute" ? "bg-[#fde8c8] text-[#7a4300]" : rel === "Morgen" ? "bg-[#e4f1fd] text-[#175c9c]" : date < today ? "bg-[#fdecea] text-[#b42318]" : "bg-[#eef0f2] text-[#4a5160]";
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold", tone)}>{rel}</span>;
}

/** Partner of an order for the lists: assigned (confirmed or not), missing (paid, still to deliver), or nothing to show. */
export function partnerState(order: Order): { kind: "assigned"; name: string; confirmed: boolean } | { kind: "missing" } | null {
  const p = effectivePartner(order);
  if (p && ((p.sentAt && !p.cancelSentAt) || p.manual)) return { kind: "assigned", name: p.name, confirmed: !p.confirmToken || Boolean(p.confirmedAt) };
  if (order.payment.status === "paid" && !DONE.includes(order.status)) return { kind: "missing" };
  return null;
}

export function PartnerChip({ order }: { order: Order }) {
  const s = partnerState(order);
  if (!s) return <span className="text-ink-soft">–</span>;
  if (s.kind === "missing") return <span className="inline-flex rounded-full bg-[#fdecea] px-2 py-0.5 text-[12px] font-semibold text-[#b42318]">Kein Partner</span>;
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold", s.confirmed ? "bg-[#e2f6ec] text-[#0a6644]" : "bg-[#fff1e0] text-[#9a4a00]")}>{s.name} · {s.confirmed ? "bestätigt" : "nicht bestätigt"}</span>;
}

export { DayBadge };

/** One delivery as a card – big time window, address (Maps), phone (call), bouquet, partner, quick status. */
export function DeliveryCard({ order: o, today, settings }: { order: Order; today: string; settings: Pick<SiteSettings, "orderStatuses"> }) {
  const r = o.recipient;
  const done = DONE.includes(o.status);
  return (
    <article className={cn("bl-card space-y-3 p-4", done && "opacity-60")} data-testid="delivery-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[20px] font-bold leading-tight tabular-nums text-ink">{o.delivery.none ? "Nach Absprache" : o.delivery.windowLabel || "Ganztägig"}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-[#5f5c56]">
            <DayBadge date={o.delivery.date} today={today} /> {formatDateShort(o.delivery.date)}
            {o.delivery.express && <span className="inline-flex items-center gap-1 rounded-full bg-[#fde8ee] px-2 py-0.5 font-semibold text-[#a92a52]"><Zap className="size-3" aria-hidden />Express</span>}
          </p>
        </div>
        <StatusBadge status={o.status} label={statusLabel(settings, o.status)} />
      </div>

      <div className="text-[14px] leading-relaxed">
        <p className="font-semibold">{recipientName(o)}{r.company ? <span className="font-normal text-ink-muted"> · {r.company}</span> : null}</p>
        <a href={mapsUrl(o)} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 text-[#0a6644] underline-offset-4 hover:underline">
          <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
          <span>{r.street} {r.houseNumber}{r.addition ? `, ${r.addition}` : ""}, {r.zip} {r.city}</span>
        </a>
        {r.phone && (
          <p><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-[#0a6644] underline-offset-4 hover:underline"><Phone className="size-4" aria-hidden />{r.phone}</a></p>
        )}
        {o.delivery.note && <p className="mt-1 rounded-lg bg-[#fff8e6] px-2.5 py-1.5 text-[13px]"><span className="font-semibold">Hinweis:</span> {o.delivery.note}</p>}
      </div>

      <ul className="space-y-1 border-t border-[#efebe4] pt-2 text-[13.5px]">
        {o.lines.map((l, i) => (
          <li key={i}>
            <span className="font-semibold">{l.quantity} × {l.productName}</span>
            <span className="text-ink-muted"> ({l.custom ? "individuell" : l.sizeLabel}{l.color ? ` · ${l.color}` : ""})</span>
            {l.extras.length > 0 && <span className="text-ink-muted"> + {l.extras.map((e) => `${e.quantity > 1 ? `${e.quantity} × ` : ""}${e.name}`).join(", ")}</span>}
            {l.message && <span className="ml-1 inline-flex rounded-full bg-[#fdf3f6] px-2 py-0.5 text-[11.5px] font-semibold text-[#a92a52]">mit Grußtext</span>}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#efebe4] pt-3">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <Link href={`/admin/bestellungen/${o.id}`} className="font-semibold text-[#0a6644] underline-offset-4 hover:underline">{o.id}</Link>
          <PartnerChip order={o} />
          <span className="tabular-nums text-ink-muted">{formatPrice(o.totals.total)}</span>
        </div>
        <QuickStatusButtons orderId={o.id} status={o.status} />
      </div>
    </article>
  );
}

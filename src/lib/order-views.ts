import type { Order } from "@/types";
import { effectivePartner } from "@/lib/partners";

/**
 * Work views of the orders for the admin (navigation, Bestellungen tabs, "Heute liefern"):
 * what is delivered today / tomorrow / later, what still has no partner or no confirmation.
 * Pure – unit tested in tests/unit/order-views.test.ts.
 */

export type OrderView = "aktuell" | "heute" | "morgen" | "kommende" | "ohne-partner" | "nicht-bestaetigt" | "unbezahlt" | "alle";

export const ORDER_VIEWS: { id: OrderView; label: string }[] = [
  { id: "aktuell", label: "Aktuell" },
  { id: "heute", label: "Heute" },
  { id: "morgen", label: "Morgen" },
  { id: "kommende", label: "Kommende" },
  { id: "ohne-partner", label: "Ohne Partner" },
  { id: "nicht-bestaetigt", label: "Nicht bestätigt" },
  { id: "unbezahlt", label: "Nicht bezahlt" },
  { id: "alle", label: "Alle" },
];

export const isOrderView = (v: unknown): v is OrderView => ORDER_VIEWS.some((x) => x.id === v);

/** Overdue deliveries (not marked delivered) stay in "Aktuell" this many days. */
const OVERDUE_DAYS = 7;
const DONE = ["delivered", "undeliverable", "cancelled"];

export function shiftDay(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days, 12)).toISOString().slice(0, 10);
}

/** Paid and not cancelled – an order somebody has to bind and deliver. */
export const isLive = (o: Order) => o.payment.status === "paid" && o.status !== "cancelled";

/** Paid, still to deliver, and no partner got the order slip (nor was assigned by hand). */
export function needsPartner(o: Order): boolean {
  if (!isLive(o) || DONE.includes(o.status)) return false;
  const p = effectivePartner(o);
  return !(p && (p.sentAt || p.manual) && !p.cancelSentAt);
}

/** The order slip went out but the partner has not accepted it yet. */
export function awaitingConfirmation(o: Order): boolean {
  if (!isLive(o) || DONE.includes(o.status)) return false;
  const p = effectivePartner(o);
  return Boolean(p?.sentAt && !p.cancelSentAt && p.confirmToken && !p.confirmedAt);
}

const byDelivery = (a: Order, b: Order) =>
  a.delivery.date.localeCompare(b.delivery.date) ||
  (a.delivery.windowFrom ?? "99").localeCompare(b.delivery.windowFrom ?? "99") ||
  a.createdAt.localeCompare(b.createdAt);
const byCreatedDesc = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt);

export function inView(o: Order, view: OrderView, today: string): boolean {
  const tomorrow = shiftDay(today, 1);
  const d = o.delivery.date;
  switch (view) {
    case "heute": return isLive(o) && d === today;
    case "morgen": return isLive(o) && d === tomorrow;
    case "kommende": return isLive(o) && d > tomorrow;
    case "aktuell": return isLive(o) && (d >= today || (!DONE.includes(o.status) && d >= shiftDay(today, -OVERDUE_DAYS)));
    case "ohne-partner": return needsPartner(o);
    case "nicht-bestaetigt": return awaitingConfirmation(o);
    case "unbezahlt": return o.payment.status === "pending" || o.payment.status === "failed";
    case "alle": return true;
  }
}

/** Orders of a view, sorted: delivery views by day and window (still open before done), lists by arrival. */
export function ordersInView(orders: Order[], view: OrderView, today: string): Order[] {
  const list = orders.filter((o) => inView(o, view, today));
  if (view === "alle" || view === "unbezahlt") return list.sort(byCreatedDesc);
  if (view === "heute" || view === "morgen") return list.sort((a, b) => Number(DONE.includes(a.status)) - Number(DONE.includes(b.status)) || byDelivery(a, b));
  return list.sort(byDelivery);
}

export function viewCounts(orders: Order[], today: string): Record<OrderView, number> {
  const counts = Object.fromEntries(ORDER_VIEWS.map((v) => [v.id, 0])) as Record<OrderView, number>;
  for (const o of orders) for (const v of ORDER_VIEWS) if (inView(o, v.id, today)) counts[v.id] += 1;
  return counts;
}

/** Deliveries of today still to do (not delivered) – for the navigation badge. */
export const openToday = (orders: Order[], today: string) => orders.filter((o) => inView(o, "heute", today) && !DONE.includes(o.status)).length;

/** "Heute", "Morgen", "in 3 Tagen", "gestern", "vor 2 Tagen". */
export function relativeDay(date: string, today: string): string {
  const diff = Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Morgen";
  if (diff === -1) return "Gestern";
  return diff > 0 ? `in ${diff} Tagen` : `vor ${-diff} Tagen`;
}

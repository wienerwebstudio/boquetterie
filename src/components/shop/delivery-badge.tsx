"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { BadgeDay } from "@/lib/delivery-badge";
import { deliveryBadgeAt } from "@/lib/delivery-badge";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/client";

const ScheduleContext = createContext<{ schedule: BadgeDay[]; timezone: string } | null>(null);

/** Provides the "Heute/Morgen lieferbar" schedule to every product card of the storefront. */
export function DeliveryBadgeProvider({ schedule, timezone, children }: { schedule: BadgeDay[]; timezone: string; children: ReactNode }) {
  return <ScheduleContext.Provider value={{ schedule, timezone }}>{children}</ScheduleContext.Provider>;
}

function viennaNow(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

/**
 * "Heute lieferbar" until today's same-day cutoff, then "Morgen lieferbar" – decided in the
 * browser (pages are cached), refreshed every minute. Renders nothing on the server.
 */
export function DeliveryBadge({ sameDayCapable, deliverable }: { sameDayCapable?: boolean; deliverable?: boolean }) {
  const ctx = useContext(ScheduleContext);
  const { m } = useI18n();
  const [now, setNow] = useState<{ date: string; minutes: number } | null>(null);
  useEffect(() => {
    if (!ctx) return;
    const tick = () => setNow(viennaNow(ctx.timezone));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [ctx]);
  if (!ctx || !now) return null;
  const kind = deliveryBadgeAt(ctx.schedule, now, { sameDayCapable, deliverable });
  if (!kind) return null;
  return <span data-testid="delivery-badge" data-kind={kind}><Badge tone="success">{kind === "today" ? m.shop.card.sameDay : m.shop.card.nextDay}</Badge></span>;
}

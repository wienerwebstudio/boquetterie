import type { DeliveryZone, SiteSettings } from "@/types";
import { getAvailableDays, sameDayCutoffOn, type LocalNow } from "@/lib/delivery";

/**
 * "Heute lieferbar" / "Morgen lieferbar" on product cards. Listing pages are cached (some even
 * static), so the badge is decided in the browser from a small schedule computed on the server:
 * per day, until when a same-day order and until when an order for the next day is possible
 * (latest time over all active zones). Pure – unit tested in tests/unit/delivery-badge.test.ts.
 */

export interface BadgeDay {
  /** "YYYY-MM-DD" (shop timezone) */
  date: string;
  /** Minutes since midnight until which same-day delivery can be ordered; null = not that day. */
  today: number | null;
  /** Minutes since midnight until which delivery on the next day can be ordered; null = not possible. */
  tomorrow: number | null;
}

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n, 12)).toISOString().slice(0, 10);
};
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export function deliveryBadgeSchedule(
  zones: DeliveryZone[],
  settings: Pick<SiteSettings, "blackoutDates" | "sameDayEnabled" | "timezone">,
  from: string,
  days = 14,
): BadgeDay[] {
  const active = zones.filter((z) => z.active);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    const next = addDays(date, 1);
    let today: number | null = null;
    let tomorrow: number | null = null;
    for (const z of active) {
      // Same day: possible at the start of that day? Then until the zone's same-day cutoff.
      const startOfDay: LocalNow = { date, minutes: 0, weekday: weekday(date) };
      if (getAvailableDays({ zone: z, settings, now: startOfDay, horizonDays: 0 }).some((d) => d.sameDay)) {
        today = Math.max(today ?? 0, toMinutes(sameDayCutoffOn(z, date)));
      }
      // Next day: ordered just before the zone's cutoff (and after the same-day cutoff), is tomorrow offered?
      const cutoff = toMinutes(z.cutoff);
      if (cutoff > 0) {
        const late: LocalNow = { date, minutes: cutoff - 1, weekday: weekday(date) };
        if (getAvailableDays({ zone: z, settings, now: late, horizonDays: 1 }).some((d) => d.date === next)) tomorrow = Math.max(tomorrow ?? 0, cutoff);
      }
    }
    return { date, today, tomorrow };
  });
}

/** Which badge a product gets at this moment, or null (unknown day, nothing possible, not deliverable). */
export function deliveryBadgeAt(schedule: BadgeDay[], now: { date: string; minutes: number }, product: { sameDayCapable?: boolean; deliverable?: boolean }): "today" | "tomorrow" | null {
  if (product.deliverable === false) return null;
  const day = schedule.find((d) => d.date === now.date);
  if (!day) return null;
  if (product.sameDayCapable && day.today !== null && now.minutes < day.today) return "today";
  if (day.tomorrow !== null && now.minutes < day.tomorrow) return "tomorrow";
  return null;
}

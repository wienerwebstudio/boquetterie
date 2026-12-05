import { describe, expect, it } from "vitest";
import type { DeliveryZone } from "@/types";
import { deliveryBadgeAt, deliveryBadgeSchedule } from "@/lib/delivery-badge";

const zone = (over: Partial<DeliveryZone> = {}) => ({
  id: "wien", name: "Wien", active: true, postalCodes: ["1010-1230"], fee: 0, freeFrom: null, minOrder: 0,
  deliveryDays: [0, 1, 2, 3, 4, 5, 6], windows: [{ id: "w", label: "x", from: "09:00", to: "20:00", active: true }],
  sameDay: true, sameDayCutoff: "18:30", sameDayCutoffSunday: "17:45", cutoff: "23:59", leadDays: 1, ...over,
}) as unknown as DeliveryZone;
const settings = { blackoutDates: ["2026-12-25"], sameDayEnabled: true, timezone: "Europe/Vienna" };
const at = (date: string, hhmm: string) => ({ date, minutes: Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) });

describe("Heute / Morgen lieferbar", () => {
  const s = deliveryBadgeSchedule([zone()], settings, "2026-11-30");
  const rose = { sameDayCapable: true, deliverable: true };

  it("today until the same-day cutoff, then tomorrow", () => {
    expect(deliveryBadgeAt(s, at("2026-11-30", "10:00"), rose)).toBe("today");
    expect(deliveryBadgeAt(s, at("2026-11-30", "18:29"), rose)).toBe("today");
    expect(deliveryBadgeAt(s, at("2026-11-30", "18:30"), rose)).toBe("tomorrow");
    expect(deliveryBadgeAt(s, at("2026-11-30", "23:59"), rose)).toBeNull();
  });

  it("Sunday closes earlier (17:45)", () => {
    expect(deliveryBadgeAt(s, at("2026-12-06", "17:50"), rose)).toBe("tomorrow");
  });

  it("blackout days: no today, and no tomorrow the evening before", () => {
    const xmas = deliveryBadgeSchedule([zone()], settings, "2026-12-20");
    expect(deliveryBadgeAt(xmas, at("2026-12-25", "09:00"), rose)).toBe("tomorrow");
    expect(deliveryBadgeAt(xmas, at("2026-12-24", "20:00"), rose)).toBeNull();
    expect(deliveryBadgeAt(xmas, at("2026-12-24", "10:00"), rose)).toBe("today");
  });

  it("products that are not same-day capable only get tomorrow; undeliverable none; unknown day none", () => {
    expect(deliveryBadgeAt(s, at("2026-11-30", "10:00"), { sameDayCapable: false })).toBe("tomorrow");
    expect(deliveryBadgeAt(s, at("2026-11-30", "10:00"), { sameDayCapable: true, deliverable: false })).toBeNull();
    expect(deliveryBadgeAt(s, at("2027-03-01", "10:00"), rose)).toBeNull();
  });

  it("same-day switched off in the settings", () => {
    const off = deliveryBadgeSchedule([zone()], { ...settings, sameDayEnabled: false }, "2026-11-30");
    expect(deliveryBadgeAt(off, at("2026-11-30", "10:00"), rose)).toBe("tomorrow");
  });
});

import { describe, expect, it } from "vitest";
import type { Order } from "@/types";
import { awaitingConfirmation, needsPartner, openToday, ordersInView, relativeDay, viewCounts } from "@/lib/order-views";

const TODAY = "2026-11-28";
let n = 0;
const order = (over: Partial<Order> = {}): Order => ({
  id: `BQ-V${++n}`, token: "t", createdAt: "2026-11-27T10:00:00.000Z", status: "paid", history: [],
  recipient: { zip: "1040" } as Order["recipient"],
  delivery: { date: TODAY, windowFrom: "12:00", zoneId: "z", zoneName: "Z", fee: 0 },
  customer: { firstName: "A", lastName: "B", email: "a@b.c", phone: "1" },
  lines: [], totals: { subtotal: 0, extras: 0, delivery: 0, discount: 0, total: 50 },
  payment: { method: "card", status: "paid", paidAt: "2026-11-27T10:00:00.000Z" },
  ...over,
});
const sent = { id: "dody", name: "Dody", assignedAt: "x", sentAt: "2026-11-27T11:00:00Z", confirmToken: "tok" };

describe("order views", () => {
  const late = order({ delivery: { date: TODAY, windowFrom: "16:00", zoneId: "z", zoneName: "Z", fee: 0 }, partner: { ...sent, confirmedAt: "2026-11-27T12:00:00Z" } });
  const early = order({ partner: sent });
  const done = order({ status: "delivered", delivery: { date: TODAY, windowFrom: "09:00", zoneId: "z", zoneName: "Z", fee: 0 }, partner: { ...sent, confirmedAt: "y" } });
  const tomorrow = order({ delivery: { date: "2026-11-29", zoneId: "z", zoneName: "Z", fee: 0 } });
  const later = order({ delivery: { date: "2026-12-02", zoneId: "z", zoneName: "Z", fee: 0 }, createdAt: "2026-11-28T08:00:00.000Z" });
  const unpaid = order({ payment: { method: "card", status: "failed" } });
  const overdue = order({ delivery: { date: "2026-11-25", zoneId: "z", zoneName: "Z", fee: 0 }, status: "preparing", partner: { ...sent, confirmedAt: "y" } });
  const oldDone = order({ delivery: { date: "2026-11-01", zoneId: "z", zoneName: "Z", fee: 0 }, status: "delivered" });
  const all = [late, early, done, tomorrow, later, unpaid, overdue, oldDone];

  it("today: by window, done last; tomorrow; later", () => {
    expect(ordersInView(all, "heute", TODAY).map((o) => o.id)).toEqual([early.id, late.id, done.id]);
    expect(ordersInView(all, "morgen", TODAY).map((o) => o.id)).toEqual([tomorrow.id]);
    expect(ordersInView(all, "kommende", TODAY).map((o) => o.id)).toEqual([later.id]);
    expect(openToday(all, TODAY)).toBe(2);
  });

  it("current = from today plus overdue, never unpaid or long done", () => {
    const ids = ordersInView(all, "aktuell", TODAY).map((o) => o.id);
    expect(ids[0]).toBe(overdue.id);
    expect(ids).toContain(later.id);
    expect(ids).not.toContain(unpaid.id);
    expect(ids).not.toContain(oldDone.id);
  });

  it("partner missing / not confirmed", () => {
    expect(needsPartner(tomorrow)).toBe(true);
    expect(needsPartner(early)).toBe(false);
    expect(needsPartner(done)).toBe(false);
    expect(needsPartner(unpaid)).toBe(false);
    expect(awaitingConfirmation(early)).toBe(true);
    expect(awaitingConfirmation(late)).toBe(false);
    const c = viewCounts(all, TODAY);
    expect(c["ohne-partner"]).toBe(2); // tomorrow + later
    expect(c["nicht-bestaetigt"]).toBe(1);
    expect(c.unbezahlt).toBe(1);
    expect(c.alle).toBe(all.length);
  });

  it("relative day labels", () => {
    expect(relativeDay(TODAY, TODAY)).toBe("Heute");
    expect(relativeDay("2026-11-29", TODAY)).toBe("Morgen");
    expect(relativeDay("2026-12-01", TODAY)).toBe("in 3 Tagen");
    expect(relativeDay("2026-11-26", TODAY)).toBe("vor 2 Tagen");
  });
});

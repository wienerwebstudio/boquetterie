import { describe, expect, it } from "vitest";
import type { Order } from "@/types";
import { reviewLinks } from "@/lib/review-links";
import { reviewRequest } from "@/lib/mail/templates";
import germanReminders from "@/i18n/messages/de/reminders";
import germanMail from "@/i18n/messages/de/mail";

const order = {
  id: "BQ-ABC123", token: "tok", createdAt: "2026-11-04T10:00:00.000Z", status: "delivered", history: [],
  recipient: { firstName: "Anna", lastName: "Huber", company: "", street: "Gasse", houseNumber: "1", addition: "", zip: "1060", city: "Wien", country: "AT", phone: "" },
  delivery: { date: "2026-11-05", windowId: "am", windowLabel: "9–12 Uhr", windowFrom: "09:00", windowTo: "12:00", zoneId: "z1", zoneName: "Wien", fee: 0 },
  customer: { firstName: "Paul", lastName: "Maier", email: "paul@example.at", phone: "" },
  lines: [{ productId: "p", productName: "Rosalie", sizeId: "m", sizeLabel: "M", quantity: 1, unitPrice: 50, image: "", extras: [] }],
  totals: { subtotal: 50, extras: 0, delivery: 0, discount: 0, total: 50 },
  payment: { method: "card", status: "paid" },
} as unknown as Order;
const brand = { name: "Blumora", siteUrl: "https://blumora.at", email: "office@blumora.at" };

describe("review platform links (OP-05)", () => {
  it("shows only https links that really point at the platform", () => {
    expect(reviewLinks({})).toEqual([]);
    expect(reviewLinks({ reviewLinks: { google: "", trustpilot: "  " } })).toEqual([]);
    expect(reviewLinks({ reviewLinks: {
      google: "https://g.page/r/abc123/review",
      trustpilot: "https://www.trustpilot.com/review/blumora.at",
    } })).toEqual([
      { platform: "google", label: "Google", href: "https://g.page/r/abc123/review" },
      { platform: "trustpilot", label: "Trustpilot", href: "https://www.trustpilot.com/review/blumora.at" },
    ]);
    // Wrong platform, plain http, or something else entirely → hidden.
    expect(reviewLinks({ reviewLinks: { google: "https://www.trustpilot.com/review/blumora.at", trustpilot: "http://www.trustpilot.com/review/blumora.at" } })).toEqual([]);
    expect(reviewLinks({ reviewLinks: { google: "https://example.com/fake-reviews" } })).toEqual([]);
    expect(reviewLinks({ reviewLinks: { google: "https://search.google.com/local/writereview?placeid=X" } })).toHaveLength(1);
  });

  it("review request mail lists them for every customer – and not at all when none are set", () => {
    const without = reviewRequest({ order, brand, reviewUrl: "https://blumora.at/bewertung?x" });
    expect(without.text).not.toContain(germanMail.reviewRequest.alsoPublic);
    expect(without.html).not.toContain("trustpilot");
    const links = [{ label: "Trustpilot", href: "https://www.trustpilot.com/review/blumora.at" }];
    const withLinks = reviewRequest({ order, brand: { ...brand, reviewLinks: links }, reviewUrl: "https://blumora.at/bewertung?x" });
    expect(withLinks.html).toContain("https://www.trustpilot.com/review/blumora.at");
    expect(withLinks.text).toContain("https://www.trustpilot.com/review/blumora.at");
  });

  it("texts ask for an honest experience without incentives or gating", () => {
    for (const text of [germanReminders.reviewForm.alsoPublicText, germanMail.reviewRequest.alsoPublic]) {
      expect(text).toMatch(/kritisch/);
      expect(text).not.toMatch(/Gutschein|Rabatt|gratis|5 Sterne|zufrieden/i);
    }
  });
});

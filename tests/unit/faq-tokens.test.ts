import { describe, expect, it } from "vitest";
import { formatPaymentList, resolveFaqTokens, resolvePaymentToken } from "@/lib/faq-tokens";
import faqsJson from "../../content/faqs.json";
import { LIVE_LOCALES } from "@/i18n/config";
import { readFileSync } from "node:fs";

describe("FAQ token {zahlungsarten}", () => {
  it("lists the methods in the page language", () => {
    expect(formatPaymentList(["Apple Pay", "Kreditkarte", "PayPal"], "de")).toBe("Apple Pay, Kreditkarte und PayPal");
    expect(formatPaymentList(["Apple Pay", "PayPal"], "en")).toBe("Apple Pay and PayPal");
    expect(formatPaymentList(["Apple Pay", "PayPal"], "tr")).toBe("Apple Pay ve PayPal");
    expect(formatPaymentList(["Apple Pay", "PayPal"], "ce")).toBe("Apple Pay, PayPal");
  });

  it("replaces the token and drops its sentence when no method is available", () => {
    const text = "Bezahlen kannst du mit {zahlungsarten}. Die Auswahl siehst du im letzten Schritt.";
    expect(resolvePaymentToken(text, ["PayPal", "Klarna"], "de")).toBe("Bezahlen kannst du mit PayPal und Klarna. Die Auswahl siehst du im letzten Schritt.");
    expect(resolvePaymentToken(text, [], "de")).toBe("Die Auswahl siehst du im letzten Schritt.");
    expect(resolvePaymentToken("ohne Token", [], "de")).toBe("ohne Token");
  });

  it("never leaves the token in any language's FAQ (repository content)", () => {
    const faqs = resolveFaqTokens(faqsJson as { id: string; answer: string }[], ["PayPal"], "de");
    expect(faqs.find((f) => f.id === "f-payment")!.answer).toMatch(/^Bezahlen kannst du mit PayPal\. /);
    expect(faqs.find((f) => f.id === "f-where")).toBe((faqsJson as unknown[])[0]);
    for (const l of LIVE_LOCALES.filter((x) => x !== "de")) {
      const t = JSON.parse(readFileSync(new URL(`../../content/i18n-${l}.json`, import.meta.url), "utf8")) as { faqs: Record<string, { answer: string }> };
      const list = Object.entries(t.faqs).map(([id, f]) => ({ id, answer: f.answer }));
      for (const labels of [["PayPal", "Klarna"], []]) {
        for (const f of resolveFaqTokens(list, labels, l)) expect(f.answer, `${l} ${f.id}`).not.toMatch(/\{zahlungsarten\}|\{|\}/);
      }
      const resolved = resolveFaqTokens(list, [], l).find((f) => f.id === "f-payment")!.answer;
      expect(resolved.length, l).toBeGreaterThan(20);
    }
  });
});

/**
 * Live facts inside editorial FAQ answers. An answer may contain `{zahlungsarten}`; it is
 * replaced with the payment methods the checkout offers right now (enabled in the admin AND
 * backed by a configured provider – `getAvailablePaymentMethods`), in the page's language.
 * So "Welche Zahlungsmöglichkeiten gibt es?" always names the real methods in all languages,
 * in the FAQ, its FAQPage JSON-LD and llms-full.txt. Pure; the token is never shown – with no
 * available method the sentence holding it is dropped.
 */
import { LOCALE_INFO, type Locale } from "@/i18n/config";

export const PAYMENT_METHODS_TOKEN = "{zahlungsarten}";

/** "Apple Pay, Kreditkarte und PayPal" in the language of `locale` (plain commas where Intl has no list format). */
export function formatPaymentList(labels: string[], locale: Locale): string {
  const lang = LOCALE_INFO[locale].htmlLang;
  // Intl formats only languages it knows (not Chechen) – never fall back to another language's "and".
  if (typeof Intl.ListFormat === "function" && Intl.ListFormat.supportedLocalesOf([lang]).length) {
    return new Intl.ListFormat(lang, { style: "long", type: "conjunction" }).format(labels);
  }
  return labels.join(", ");
}

/** Replaces `{zahlungsarten}` in a text; without methods the sentence containing it is removed. */
export function resolvePaymentToken(text: string, labels: string[], locale: Locale): string {
  if (!text.includes(PAYMENT_METHODS_TOKEN)) return text;
  if (labels.length) return text.split(PAYMENT_METHODS_TOKEN).join(formatPaymentList(labels, locale));
  return text.replace(/[^.!?؟。]*\{zahlungsarten\}[^.!?؟。]*[.!?؟。]?\s*/g, "").trim();
}

/** FAQ list with the tokens of every answer resolved. Same objects where nothing changed. */
export function resolveFaqTokens<T extends { answer: string }>(faqs: T[], paymentLabels: string[], locale: Locale): T[] {
  return faqs.map((f) => {
    const answer = resolvePaymentToken(f.answer, paymentLabels, locale);
    return answer === f.answer ? f : { ...f, answer };
  });
}

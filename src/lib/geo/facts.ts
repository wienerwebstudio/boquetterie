/**
 * Fact extraction from free text in any shop language – pure, used by the GEO report
 * (src/lib/geo/audit.ts) to compare editorial texts with the live configuration.
 *
 * Only unambiguous forms are read: clock times with minutes ("18:30", "18.30", "18 h 30",
 * "6:30 pm"), euro amounts with a currency sign ("4,90 €", "€4.90", "4.90 EUR"), payment brand
 * names, and German weekday names. Arabic-Indic and Persian digits are normalised first.
 */

const ARABIC_INDIC = /[٠-٩]/g;
const PERSIAN = /[۰-۹]/g;

/** "١٨:٣٠" / "۱۸:۳۰" → "18:30"; also the Arabic decimal separator "٫" → ",". */
export function normalizeDigits(text: string): string {
  return text
    .replace(ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(PERSIAN, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ",")
    .replace(/[   ]/g, " ");
}

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (h: number, m: number) => `${pad(h)}:${pad(m)}`;

const AMOUNT = /(?:€|EUR)\s?(\d{1,4})[.,](\d{2})(?!\d)|(?<![\d.,])(\d{1,4})[.,](\d{2})\s?(?:€|EUR|евро|євро|euro)/gi;

/** Euro amounts in cents (only numbers next to a currency sign/word). */
export function extractAmounts(text: string): number[] {
  const t = normalizeDigits(text);
  const out: number[] = [];
  for (const m of t.matchAll(AMOUNT)) {
    const euros = m[1] ?? m[3];
    const cents = m[2] ?? m[4];
    out.push(Number(euros) * 100 + Number(cents));
  }
  return out;
}

/** Clock times with minutes as "HH:MM" (amounts are removed first, so "4.90 €" is no time). */
export function extractTimes(text: string): string[] {
  const t = normalizeDigits(text).replace(AMOUNT, " ");
  const out: string[] = [];
  // 12-hour clock: "6:30 pm", "6.30 p.m."
  const twelve = /(?<![\d:.])(\d{1,2})[:.](\d{2})\s?([ap])\.?\s?m\b\.?/gi;
  let rest = t.replace(twelve, (_m, h: string, mm: string, ap: string) => {
    let hour = Number(h) % 12;
    if (ap.toLowerCase() === "p") hour += 12;
    if (Number(mm) <= 59) out.push(hhmm(hour, Number(mm)));
    return " ";
  });
  // French "18 h 30" / "18h30"
  rest = rest.replace(/(?<!\d)(\d{1,2})\s?h\s?(\d{2})(?!\d)/g, (_m, h: string, mm: string) => {
    if (Number(h) <= 23 && Number(mm) <= 59) out.push(hhmm(Number(h), Number(mm)));
    return " ";
  });
  // 24-hour "18:30" / "18.30" (not part of a date such as "24.12.2026" or a decimal like "1.5")
  for (const m of rest.matchAll(/(?<![\d.:,])(\d{1,2})[:.](\d{2})(?![\d.:,]\d)/g)) {
    const h = Number(m[1]);
    const mm = Number(m[2]);
    if (h <= 23 && mm <= 59) out.push(hhmm(h, mm));
  }
  return out;
}

/** Payment brands that may appear in texts (ids as in settings.payments). Cards are named too generically to check. */
export const PAYMENT_BRANDS: { id: string; label: string; re: RegExp }[] = [
  { id: "apple_pay", label: "Apple Pay", re: /apple\s?pay/i },
  { id: "google_pay", label: "Google Pay", re: /google\s?pay/i },
  { id: "paypal", label: "PayPal", re: /pay\s?pal/i },
  { id: "klarna", label: "Klarna", re: /klarna/i },
  { id: "eps", label: "eps", re: /(?<![\p{L}\d])eps(?![\p{L}\d])/iu },
];

/** Payment method ids named in a text. */
export function extractPaymentBrands(text: string): string[] {
  return PAYMENT_BRANDS.filter((b) => b.re.test(text)).map((b) => b.id);
}

const DE_WEEKDAYS: [RegExp, number][] = [
  [/\bsonntags?\b|\bsonntag\b/i, 0], [/\bmontags?\b/i, 1], [/\bdienstags?\b/i, 2], [/\bmittwochs?\b/i, 3],
  [/\bdonnerstags?\b/i, 4], [/\bfreitags?\b/i, 5], [/\bsamstags?\b/i, 6],
];

/**
 * Weekdays named in a German text. "Montag bis Samstag" / "Mo–Sa" style ranges are expanded.
 * Returns null when the text names no weekday.
 */
export function extractGermanWeekdays(text: string): number[] | null {
  const names = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];
  const days = new Set<number>();
  const range = /\b(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)s?\s*(?:bis|–|-)\s*(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)s?\b/gi;
  const rest = text.replace(range, (_m, a: string, b: string) => {
    const from = names.indexOf(a.toLowerCase());
    const to = names.indexOf(b.toLowerCase());
    for (let d = from; ; d = (d + 1) % 7) {
      days.add(d);
      if (d === to) break;
    }
    return " ";
  });
  for (const [re, d] of DE_WEEKDAYS) if (re.test(rest)) days.add(d);
  return days.size ? [...days].sort((a, b) => a - b) : null;
}

/** Same-day claims (German/English) – for the check against `sameDayEnabled`. */
export function claimsSameDay(text: string): boolean {
  return /am selben tag|noch heute|same[\s-]day/i.test(text);
}

/** Four-digit years 2020–2099 named in a text. */
export function extractYears(text: string): number[] {
  return [...normalizeDigits(text).matchAll(/(?<!\d)(20[2-9]\d)(?!\d)/g)].map((m) => Number(m[1]));
}

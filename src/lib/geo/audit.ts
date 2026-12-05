/**
 * GEO report (docs/seo/GEO.md §8): checks that AI crawlers may read the shop, that /llms.txt and
 * every language state the same, current facts as the live configuration, and which buying
 * questions each language answers. Pure – the data comes from src/lib/geo/audit-data.ts.
 *
 * No scores, no ranking estimates, no calls to AI services. Each finding names its source,
 * language, what was found and what was expected.
 */
import type { DeliveryZone, FAQ, LandingPage, Review, SiteSettings } from "@/types";
import { AI_AND_SEARCH_CRAWLERS, isAllowed, type RobotsRule } from "@/lib/geo/robots-eval";
import {
  claimsSameDay, extractAmounts, extractGermanWeekdays, extractPaymentBrands, extractTimes, extractYears, PAYMENT_BRANDS,
} from "@/lib/geo/facts";
import { PAYMENT_METHODS_TOKEN } from "@/lib/faq-tokens";

export type GeoLevel = "error" | "warning" | "info";

export interface GeoFinding {
  id: string;
  level: GeoLevel;
  locale?: string;
  source: string;
  message: string;
  expected?: string;
  found?: string;
  /** Admin page where it can be fixed. */
  href?: string;
}

/** One shop language: its (translated) texts. FAQ answers are the stored ones (token not resolved). */
export interface GeoLocaleContent {
  locale: string;
  settings: SiteSettings;
  faqs: FAQ[];
  landingPages: LandingPage[];
}

export interface GeoAuditInput {
  /** Shop-local date YYYY-MM-DD. */
  today: string;
  /** German settings and all delivery zones (active and inactive). */
  settings: SiteSettings;
  zones: DeliveryZone[];
  /** Methods the checkout offers now (enabled AND provider configured). */
  availablePayments: { id: string; label: string }[];
  robots: { rules?: RobotsRule | RobotsRule[]; sitemap?: string | string[] };
  /** Paths every crawler must be allowed to fetch (home, llms, delivery, FAQ, a product …). */
  robotsProbePaths: string[];
  llmsTxt: string;
  llmsFull: string;
  /** German first. */
  locales: GeoLocaleContent[];
  /** Product/extra prices and other amounts that texts may legitimately name (EUR). */
  knownAmounts: number[];
  reviews: Review[];
  /** All content documents (any language) for the brand checks: name → document. */
  documents: Record<string, unknown>;
  /** Previous phone number that must not appear any more. */
  oldPhone?: string;
  /** Paid orders per AI channel (from the stored orders – not an estimate). */
  aiChannels?: { key: string; label: string; orders30: number; revenue30: number; orders90: number; revenue90: number }[];
}

/** Buying questions of the fact matrix (FAQ ids). */
export const BUYING_QUESTIONS: { id: string; label: string }[] = [
  { id: "f-where", label: "Liefergebiet & Kosten" },
  { id: "f-today", label: "Heute noch / Bestellschluss" },
  { id: "f-express", label: "Express" },
  { id: "f-window", label: "Zeitfenster / Sonntag" },
  { id: "f-payment", label: "Zahlarten" },
  { id: "f-abroad", label: "Bestellen aus dem Ausland" },
  { id: "f-business", label: "Firmen / Hotels" },
];

/** FAQ ids whose answers state delivery facts (times, amounts). */
const FACT_FAQ_IDS = ["f-where", "f-today", "f-express", "f-window"];

export type MatrixCell = "ok" | "missing" | "untranslated" | "conflict";

export interface GeoReport {
  findings: GeoFinding[];
  matrix: { locale: string; cells: Record<string, MatrixCell> }[];
  counts: Record<GeoLevel, number>;
  aiChannels: NonNullable<GeoAuditInput["aiChannels"]>;
}

const eurDe = (v: number) => `${v.toFixed(2).replace(".", ",")} €`;
const cents = (v: number) => Math.round(v * 100);
const ORDER: Record<GeoLevel, number> = { error: 0, warning: 1, info: 2 };
const WEEKDAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

interface FactText { source: string; text: string; faqId?: string; href: string }

/** FAQ answers about the order deadline: only cutoff times are right there, not window bounds. */
const CUTOFF_FAQ_IDS = ["f-today", "f-express"];

/** The texts of one language that state facts (description, announcement, trust, delivery FAQ, topic pages). */
function factTexts(c: GeoLocaleContent): FactText[] {
  const out: FactText[] = [];
  const s = c.settings;
  out.push({ source: "Einstellungen › SEO-Beschreibung", text: s.seo.defaultDescription, href: "/admin/einstellungen" });
  s.announcement.messages.forEach((m, i) => out.push({ source: `Einstellungen › Ankündigung ${i + 1}`, text: m, href: "/admin/einstellungen" }));
  s.trust.forEach((t, i) => out.push({ source: `Einstellungen › Vertrauensleiste ${i + 1}`, text: `${t.title} ${t.text}`, href: "/admin/einstellungen" }));
  for (const f of c.faqs) if (FACT_FAQ_IDS.includes(f.id)) out.push({ source: `FAQ ${f.id}`, text: f.answer, faqId: f.id, href: "/admin/faq" });
  for (const p of c.landingPages) {
    out.push({ source: `Themenseite ${p.slug} › Einleitung`, text: p.intro ?? "", href: "/admin/landingpages" });
    p.sections.forEach((sec, i) => {
      if (sec.placeholder) return;
      out.push({ source: `Themenseite ${p.slug} › Abschnitt ${i + 1}`, text: [sec.heading ?? "", ...sec.paragraphs].join(" "), href: "/admin/landingpages" });
    });
  }
  return out;
}

/** Texts that may name payment methods: all of the above plus every FAQ answer. */
function paymentTexts(c: GeoLocaleContent): FactText[] {
  const texts = factTexts(c);
  for (const f of c.faqs) if (!FACT_FAQ_IDS.includes(f.id)) texts.push({ source: `FAQ ${f.id}`, text: f.answer, faqId: f.id, href: "/admin/faq" });
  return texts;
}

function allStrings(value: unknown, path: string, out: { path: string; text: string }[]) {
  if (typeof value === "string") out.push({ path, text: value });
  else if (Array.isArray(value)) {
    value.forEach((v, i) => {
      const key = v && typeof v === "object" ? ((v as { slug?: unknown; id?: unknown }).slug ?? (v as { id?: unknown }).id) : undefined;
      allStrings(v, `${path}[${typeof key === "string" ? key : i}]`, out);
    });
  }
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) allStrings(v, path ? `${path}.${k}` : k, out);
}

export function runGeoAudit(input: GeoAuditInput): GeoReport {
  const findings: GeoFinding[] = [];
  const add = (f: GeoFinding) => findings.push(f);
  const siteUrl = input.settings.seo.siteUrl.replace(/\/$/, "");
  const activeZones = input.zones.filter((z) => z.active);
  const vienna = activeZones.filter((z) => z.region === "Wien");
  const sameDayOn = input.settings.sameDayEnabled && activeZones.some((z) => z.sameDay);

  /* ---- R: crawler access ---- */
  const blocked: string[] = [];
  for (const bot of AI_AND_SEARCH_CRAWLERS) {
    for (const path of input.robotsProbePaths) if (!isAllowed(input.robots.rules, bot, path)) blocked.push(`${bot} ${path}`);
  }
  if (blocked.length) {
    add({ id: "R-1", level: "error", source: "robots.txt", message: "KI- oder Such-Crawler sind von öffentlichen Seiten ausgesperrt.", found: blocked.slice(0, 12).join(", ") + (blocked.length > 12 ? ` … (+${blocked.length - 12})` : ""), expected: "alle erlaubt" });
  }
  const sitemaps = ([] as string[]).concat(input.robots.sitemap ?? []);
  if (!sitemaps.includes(`${siteUrl}/sitemap.xml`)) {
    add({ id: "R-2", level: "error", source: "robots.txt", message: "Sitemap-Eintrag fehlt oder zeigt auf eine andere Adresse.", found: sitemaps.join(", ") || "–", expected: `${siteUrl}/sitemap.xml` });
  }

  /* ---- L: llms.txt ---- */
  const llms = input.llmsTxt;
  const missing: string[] = [];
  for (const fee of [...new Set(vienna.map((z) => z.fee))]) if (fee > 0 && !llms.includes(eurDe(fee))) missing.push(`Gebühr ${eurDe(fee)}`);
  if (sameDayOn) {
    for (const z of vienna.filter((x) => x.sameDay)) {
      if (!llms.includes(z.sameDayCutoff)) missing.push(`Bestellschluss ${z.sameDayCutoff}`);
      if (z.sameDayCutoffSunday && !llms.includes(z.sameDayCutoffSunday)) missing.push(`Sonntags-Bestellschluss ${z.sameDayCutoffSunday}`);
    }
  }
  for (const p of input.availablePayments) if (!llms.includes(p.label)) missing.push(`Zahlart ${p.label}`);
  const brand = input.settings.brand;
  if (brand.email && !brand.email.startsWith("[") && !llms.includes(brand.email)) missing.push("E-Mail");
  if (brand.phone && !brand.phone.startsWith("[") && !llms.includes(brand.phone)) missing.push("Telefon");
  if (brand.social?.whatsapp && !llms.includes(brand.social.whatsapp)) missing.push("WhatsApp-Link");
  if (!llms.includes(`${siteUrl}/llms-full.txt`)) missing.push("Link auf /llms-full.txt");
  if (missing.length) add({ id: "L-1", level: "error", source: "/llms.txt", message: "Kernfakten fehlen in /llms.txt.", found: [...new Set(missing)].join(", ") });

  const payLine = /^- Bezahlung: (.*)$/m.exec(llms)?.[1] ?? "";
  const unavailable = input.settings.payments.filter((p) => !input.availablePayments.some((a) => a.id === p.id));
  const wrongPay = unavailable.filter((p) => payLine.includes(p.label));
  if (wrongPay.length) add({ id: "L-1", level: "error", source: "/llms.txt", message: "Nennt Zahlarten, die der Checkout derzeit nicht anbietet.", found: wrongPay.map((p) => p.label).join(", "), expected: input.availablePayments.map((p) => p.label).join(", ") });

  for (const [name, text] of [["/llms.txt", llms], ["/llms-full.txt", input.llmsFull]] as const) {
    const urls = [...text.matchAll(/https?:\/\/[^\s)>\]]+/g)].map((m) => m[0]);
    const foreign = urls.filter((u) => {
      if (u.startsWith(siteUrl)) return false;
      return !Object.values(brand.social ?? {}).some((s) => s && u.startsWith(s));
    });
    const notCrawlable = urls.filter((u) => u.startsWith(siteUrl) && !isAllowed(input.robots.rules, "OAI-SearchBot", new URL(u).pathname));
    if (notCrawlable.length) add({ id: "L-2", level: "error", source: name, message: "Verlinkte Shop-Seiten sind für Crawler gesperrt.", found: [...new Set(notCrawlable)].slice(0, 8).join(", ") });
    if (foreign.some((u) => /bloomery/i.test(u))) add({ id: "L-2", level: "error", source: name, message: "Verlinkt die alte Domain.", found: foreign.filter((u) => /bloomery/i.test(u)).join(", ") });
    const placeholder = /\[[^\]]*\](?!\()/.exec(text);
    if (placeholder) add({ id: "L-3", level: "error", source: name, message: "Enthält einen Platzhalter.", found: placeholder[0] });
    if (/bloomery/i.test(text)) add({ id: "L-3", level: "error", source: name, message: "Nennt den alten Namen „Bloomery“." });
    if (text.includes(PAYMENT_METHODS_TOKEN)) add({ id: "L-3", level: "error", source: name, message: `Enthält den ungefüllten Platzhalter ${PAYMENT_METHODS_TOKEN}.` });
  }

  /* ---- F: facts in the texts of every language ---- */
  const cutoffTimes = new Set<string>();
  for (const z of activeZones) {
    cutoffTimes.add(z.cutoff);
    if (z.sameDay) cutoffTimes.add(z.sameDayCutoff);
    if (z.sameDayCutoffSunday) cutoffTimes.add(z.sameDayCutoffSunday);
  }
  const allowedTimes = new Set<string>(cutoffTimes);
  for (const z of activeZones) for (const w of z.windows) { allowedTimes.add(w.from); allowedTimes.add(w.to); }
  const allowedAmounts = new Set<number>(input.knownAmounts.map(cents));
  for (const z of activeZones) {
    allowedAmounts.add(cents(z.fee));
    if (z.freeFrom) allowedAmounts.add(cents(z.freeFrom));
    if (z.minOrder) allowedAmounts.add(cents(z.minOrder));
    for (const w of z.windows) if (w.surcharge) allowedAmounts.add(cents(w.surcharge));
  }
  const availableIds = new Set(input.availablePayments.map((p) => p.id));
  const conflicts = new Map<string, Set<string>>(); // locale → faq ids with a conflict

  for (const c of input.locales) {
    const markConflict = (faqId?: string) => {
      if (!faqId) return;
      conflicts.set(c.locale, (conflicts.get(c.locale) ?? new Set()).add(faqId));
    };
    for (const t of factTexts(c)) {
      const allowed = t.faqId && CUTOFF_FAQ_IDS.includes(t.faqId) ? cutoffTimes : allowedTimes;
      const times = [...new Set(extractTimes(t.text))].filter((x) => !allowed.has(x));
      if (times.length) {
        add({ id: "F-1", level: "warning", locale: c.locale, source: t.source, href: t.href, message: "Uhrzeit passt zu keinem Bestellschluss oder Zeitfenster der Liefergebiete (bei Umrechnung in eine andere Ortszeit ist das in Ordnung).", found: times.join(", "), expected: [...allowed].sort().join(", ") });
        markConflict(t.faqId);
      }
      const amounts = [...new Set(extractAmounts(t.text))].filter((x) => !allowedAmounts.has(x));
      if (amounts.length) {
        add({ id: "F-2", level: "warning", locale: c.locale, source: t.source, href: t.href, message: "Betrag passt zu keiner Liefergebühr, Grenze oder keinem Preis.", found: amounts.map((a) => eurDe(a / 100)).join(", ") });
        markConflict(t.faqId);
      }
      if (!sameDayOn && (c.locale === "de" || c.locale === "en") && claimsSameDay(t.text)) {
        add({ id: "F-5", level: "error", locale: c.locale, source: t.source, href: t.href, message: "Text verspricht Lieferung am selben Tag, Same-Day ist aber ausgeschaltet." });
        markConflict(t.faqId);
      }
    }
    for (const t of paymentTexts(c)) {
      const wrong = extractPaymentBrands(t.text).filter((id) => !availableIds.has(id));
      if (wrong.length) {
        add({ id: "F-3", level: "error", locale: c.locale, source: t.source, href: t.href, message: "Nennt eine Zahlart, die der Checkout derzeit nicht anbietet.", found: wrong.map((id) => PAYMENT_BRANDS.find((b) => b.id === id)!.label).join(", "), expected: input.availablePayments.map((p) => p.label).join(", ") });
        markConflict(t.faqId);
      }
    }
  }
  for (const z of activeZones) {
    const named = z.note ? extractGermanWeekdays(z.note) : null;
    if (!named) continue;
    const days = [...new Set(z.deliveryDays)].sort((a, b) => a - b);
    if (named.join(",") !== days.join(",")) {
      add({ id: "F-4", level: "error", locale: "de", source: `Liefergebiet ${z.name} › Hinweis`, href: "/admin/liefergebiete", message: "Hinweistext nennt andere Liefertage als die eingestellten.", found: named.map((d) => WEEKDAY_SHORT[d]).join(", "), expected: days.map((d) => WEEKDAY_SHORT[d]).join(", ") });
    }
  }

  /* ---- K: buying questions per language ---- */
  const de = input.locales.find((c) => c.locale === "de");
  const matrix = input.locales.map((c) => {
    const cells: Record<string, MatrixCell> = {};
    for (const q of BUYING_QUESTIONS) {
      const f = c.faqs.find((x) => x.id === q.id);
      const deFaq = de?.faqs.find((x) => x.id === q.id);
      // Question or answer still German (answers may differ only in the filled-in payment labels).
      const untranslated = c.locale !== "de" && deFaq && (f?.question.trim() === deFaq.question.trim() || f?.answer.trim() === deFaq.answer.trim());
      if (!f || !f.answer.trim()) cells[q.id] = "missing";
      else if (untranslated) cells[q.id] = "untranslated";
      else if (conflicts.get(c.locale)?.has(q.id)) cells[q.id] = "conflict";
      else cells[q.id] = "ok";
    }
    const gaps = BUYING_QUESTIONS.filter((q) => cells[q.id] === "missing" || cells[q.id] === "untranslated");
    if (gaps.length) add({ id: "K-1", level: "warning", locale: c.locale, source: "FAQ", href: "/admin/faq", message: "Kauf-Fragen ohne Antwort in dieser Sprache.", found: gaps.map((q) => `${q.label} (${cells[q.id] === "missing" ? "fehlt" : "unübersetzt"})`).join(", ") });
    return { locale: c.locale, cells };
  });
  if ([brand.email, brand.phone, brand.address.street].some((v) => !v || v.startsWith("["))) {
    add({ id: "K-2", level: "warning", source: "Einstellungen › Marke", href: "/admin/einstellungen", message: "Firmendaten (E-Mail, Telefon oder Adresse) sind noch Platzhalter – sie fehlen in Organization-Daten und llms.txt." });
  }

  /* ---- B: brand ---- */
  const hits: string[] = [];
  const phoneHits: string[] = [];
  for (const [name, doc] of Object.entries(input.documents)) {
    const strings: { path: string; text: string }[] = [];
    allStrings(doc, "", strings);
    for (const s of strings) {
      if (/bloomery/i.test(s.text)) hits.push(`${name}: ${s.path}`);
      if (input.oldPhone && s.text.replace(/\s/g, "").includes(input.oldPhone.replace(/\s/g, ""))) phoneHits.push(`${name}: ${s.path}`);
    }
  }
  if (hits.length) add({ id: "B-1", level: "error", source: "Inhalte", message: "Der alte Name „Bloomery“ steht noch im Inhalt (fremde EU-Marke).", found: hits.slice(0, 10).join(" · ") + (hits.length > 10 ? ` … (+${hits.length - 10})` : "") });
  if (phoneHits.length) add({ id: "B-1", level: "error", source: "Inhalte", message: "Die alte Telefonnummer steht noch im Inhalt.", found: phoneHits.slice(0, 10).join(" · ") });
  const social = Object.values(brand.social ?? {}).filter((v): v is string => Boolean(v && v.trim()));
  if (social.some((u) => /linkedin\.com\/in\//i.test(u))) add({ id: "B-2", level: "warning", source: "Einstellungen › Social", href: "/admin/einstellungen", message: "LinkedIn zeigt auf ein Personenprofil (/in/…) statt auf eine Unternehmensseite (/company/…).", found: social.find((u) => /linkedin\.com\/in\//i.test(u)) });
  const insecure = social.filter((u) => /^http:\/\//i.test(u));
  if (insecure.length) add({ id: "B-2", level: "warning", source: "Einstellungen › Social", href: "/admin/einstellungen", message: "Profil-Links ohne https.", found: insecure.join(", ") });

  /* ---- T: freshness ---- */
  const year = Number(input.today.slice(0, 4));
  for (const c of input.locales) {
    for (const p of c.landingPages) {
      const texts = [p.title, p.intro ?? "", p.seo?.title ?? "", p.seo?.description ?? "", ...p.sections.flatMap((s) => [s.heading ?? "", ...s.paragraphs])].join(" ");
      const past = [...new Set(extractYears(texts).filter((y) => y < year))];
      if (past.length) add({ id: "T-1", level: "warning", locale: c.locale, source: `Themenseite ${p.slug}`, href: "/admin/landingpages", message: "Nennt ein vergangenes Jahr – Saisontext für dieses Jahr nachziehen?", found: past.join(", "), expected: String(year) });
    }
  }
  const upcoming = (input.settings.blackoutDates ?? []).filter((d) => d >= input.today);
  const month = Number(input.today.slice(5, 7));
  if (!upcoming.length && (month === 11 || month === 12)) {
    add({ id: "T-2", level: "info", source: "Einstellungen › Sperrtage", href: "/admin/einstellungen", message: "Keine künftigen Liefersperren eingetragen – Feiertagsplan (24.12.–6.1.) eintragen?" });
  }
  const newest = input.reviews.filter((r) => r.verified && !r.demo).map((r) => r.date).sort().pop();
  if (newest) {
    const age = Math.round((Date.parse(input.today) - Date.parse(newest)) / 86_400_000);
    if (age > 60) add({ id: "T-3", level: "info", source: "Bewertungen", href: "/admin/bewertungen", message: `Neueste verifizierte Bewertung ist ${age} Tage alt.`, found: newest });
  }

  findings.sort((a, b) => ORDER[a.level] - ORDER[b.level] || a.id.localeCompare(b.id));
  const counts = { error: 0, warning: 0, info: 0 } as Record<GeoLevel, number>;
  for (const f of findings) counts[f.level] += 1;
  return { findings, matrix, counts, aiChannels: input.aiChannels ?? [] };
}

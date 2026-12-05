import {
  OUTREACH_LEGAL_BASES,
  type OutreachCategory, type OutreachContact, type OutreachLegalBasis,
} from "@/types/outreach";

/**
 * Legal gate for outreach mails (pure, no server imports – also used by the admin UI).
 *
 * § 174 TKG 2021: e-mails for direct advertising need the recipient's prior consent – in
 * Austria for businesses as well as consumers (WKO). Exception: own customers under strict
 * conditions. Recipients on the RTR ECG list must not get unsolicited commercial mail.
 * So a contact is only mailed with a documented legal basis; without one, queueing and
 * sending skip it with a reason. This is a technical safeguard, not legal advice – the
 * owners have the bases confirmed (WKO legal service / lawyer) before the first real send.
 * See docs/OUTREACH.md "Rechtliches".
 */

export const LEGAL_BASIS_LABELS: Record<OutreachLegalBasis, string> = {
  einwilligung: "Einwilligung liegt vor",
  bestandskunde: "Bestandskunde (Ausnahme § 174 TKG)",
  "presse-themenvorschlag": "Presse: Themenvorschlag",
  "einkauf-partneranfrage": "Einkauf: Partneranfrage an Floristik",
};

export const LEGAL_BASIS_HINTS: Record<OutreachLegalBasis, string> = {
  einwilligung: "Ausdrückliche, vorherige Zustimmung zu E-Mails von Blumora (z. B. im Gespräch, per Formular, auf eine Anfrage hin). Datum und Nachweis sind Pflicht.",
  bestandskunde: "Adresse stammt aus einem eigenen Verkauf, Mail bewirbt ähnliche eigene Produkte, Abmeldung war beim Erheben möglich und wurde nicht genutzt. Nachweis (z. B. Bestellnummer) und ECG-Prüfung sind Pflicht.",
  "presse-themenvorschlag": "Sachlicher Themen- oder Aufnahmevorschlag an eine Redaktion, kein Verkaufsangebot. Nur für die Kategorien Presse und Communitymedien. Einschätzung rechtlich bestätigen lassen; ECG-Prüfung ist Pflicht.",
  "einkauf-partneranfrage": "Blumora fragt eine Floristik als Lieferantin an (Einkauf, kein Verkauf). Nur für die Kategorie Florist. Einschätzung rechtlich bestätigen lassen; ECG-Prüfung ist Pflicht.",
};

/** Categories a basis is limited to (missing = every category). */
const BASIS_CATEGORIES: Partial<Record<OutreachLegalBasis, OutreachCategory[]>> = {
  "presse-themenvorschlag": ["presse", "community"],
  "einkauf-partneranfrage": ["florist"],
};

/** Bases that need a documented ECG-list check (everything except explicit consent). */
const NEEDS_ECG: ReadonlySet<OutreachLegalBasis> = new Set(["bestandskunde", "presse-themenvorschlag", "einkauf-partneranfrage"]);

export const isLegalBasis = (v: unknown): v is OutreachLegalBasis => OUTREACH_LEGAL_BASES.some((b) => b === v);

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "2026-12-05", "5.12.2026" or "05.12.2026" → "2026-12-05"; anything else (or an impossible date) → "". */
export function parseDay(raw: unknown): string {
  const v = typeof raw === "string" ? raw.trim() : "";
  if (!v) return "";
  let y: number, m: number, d: number;
  const iso = DAY_RE.exec(v);
  const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(v);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (de) [y, m, d] = [Number(de[3]), Number(de[2]), Number(de[1])];
  else return "";
  const day = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const t = Date.UTC(y, m - 1, d);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === day ? day : "";
}

/** Free text from an import column ("Einwilligung", "Presse", "Bestandskunde" …) → basis, or undefined. */
export function parseLegalBasis(raw: unknown): OutreachLegalBasis | undefined {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!v) return undefined;
  if (isLegalBasis(v)) return v;
  if (/einwillig|consent|opt.?in|zustimm/.test(v)) return "einwilligung";
  if (/bestandskund|stammkund|existing.?customer/.test(v)) return "bestandskunde";
  if (/presse|redaktion|themenvorschlag|press|editorial/.test(v)) return "presse-themenvorschlag";
  if (/einkauf|partneranfrage|lieferant|supplier/.test(v)) return "einkauf-partneranfrage";
  return undefined;
}

/** Today's date in Vienna (YYYY-MM-DD). */
export function viennaToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export type LegalFields = Pick<OutreachContact, "category" | "legalBasis" | "consentAt" | "consentNote" | "ecgCheckedAt">;

/**
 * Why this contact must not be mailed right now – or null when its legal basis is
 * documented completely. Shown in the admin and stored as the skip reason.
 */
export function legalBlockReason(c: LegalFields, today = viennaToday()): string | null {
  const basis = c.legalBasis;
  if (!isLegalBasis(basis)) return "Keine Rechtsgrundlage hinterlegt (§ 174 TKG) – im Kontakt eintragen";
  const allowed = BASIS_CATEGORIES[basis];
  if (allowed && !allowed.includes(c.category)) return `Rechtsgrundlage „${LEGAL_BASIS_LABELS[basis]}“ passt nicht zur Kategorie dieses Kontakts`;
  const consentAt = parseDay(c.consentAt);
  const note = (c.consentNote ?? "").trim();
  if (basis === "einwilligung") {
    if (!consentAt) return "Einwilligung ohne Datum – bitte Datum eintragen";
    if (!note) return "Einwilligung ohne Nachweis – bitte eintragen, wie und wo sie erteilt wurde";
  }
  if (consentAt && consentAt > today) return "Datum der Einwilligung liegt in der Zukunft";
  if (basis === "bestandskunde" && !note) return "Bestandskunde ohne Nachweis – bitte z. B. die Bestellnummer eintragen";
  if (NEEDS_ECG.has(basis)) {
    const ecg = parseDay(c.ecgCheckedAt);
    if (!ecg) return "ECG-Liste der RTR nicht geprüft – Prüfdatum eintragen";
    if (ecg > today) return "Datum der ECG-Prüfung liegt in der Zukunft";
  }
  return null;
}

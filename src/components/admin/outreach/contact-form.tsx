"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveOutreachContactAction } from "@/app/admin/outreach/actions";
import { Banner, Field, inputCls } from "@/components/admin/controls";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/outreach/format";
import { LEGAL_BASIS_HINTS, LEGAL_BASIS_LABELS, isLegalBasis, legalBlockReason } from "@/lib/outreach/legal";
import { OUTREACH_CATEGORIES, OUTREACH_LEGAL_BASES, OUTREACH_STATUSES, type OutreachContact } from "@/types/outreach";
import { btnPrimary } from "./bits";

type Values = Pick<OutreachContact, "company" | "salutation" | "firstName" | "lastName" | "email" | "phone" | "district" | "category" | "website" | "notes" | "status"> & {
  tags: string; language: "de" | "en"; legalBasis: string; consentAt: string; consentNote: string; ecgCheckedAt: string;
};

const EMPTY: Values = {
  company: "", salutation: "", firstName: "", lastName: "", email: "", phone: "", district: "", category: "florist", website: "", notes: "", status: "neu", tags: "", language: "de",
  legalBasis: "", consentAt: "", consentNote: "", ecgCheckedAt: "",
};

export function ContactForm({ contact }: { contact?: OutreachContact }) {
  const router = useRouter();
  const [v, setV] = useState<Values>(() => (contact ? {
    ...EMPTY, ...contact, tags: contact.tags.join(", "), language: contact.language ?? "de",
    legalBasis: contact.legalBasis ?? "", consentAt: contact.consentAt ?? "", consentNote: contact.consentNote ?? "", ecgCheckedAt: contact.ecgCheckedAt ?? "",
  } : EMPTY));
  const legalBlock = legalBlockReason({ ...v, legalBasis: isLegalBasis(v.legalBasis) ? v.legalBasis : undefined });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof Values>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const r = await saveOutreachContactAction(contact?.id ?? null, v);
          setMsg({ ok: r.ok, text: r.message });
          if (r.ok && !contact && r.id) router.push(`/admin/outreach/kontakte/${r.id}`);
          else if (r.ok) router.refresh();
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Firma" htmlFor="c-company" className="sm:col-span-2"><input id="c-company" value={v.company} onChange={set("company")} className={inputCls} /></Field>
        <Field label="Anrede" htmlFor="c-sal">
          <select id="c-sal" value={v.salutation} onChange={set("salutation")} className={inputCls}>
            <option value="">– (Guten Tag)</option>
            <option value="frau">Frau</option>
            <option value="herr">Herr</option>
          </select>
        </Field>
        <Field label="Sprache der Mails" htmlFor="c-lang">
          <select id="c-lang" value={v.language} onChange={set("language")} className={inputCls}>
            <option value="de">Deutsch</option>
            <option value="en">Englisch</option>
          </select>
        </Field>
        <Field label="Vorname" htmlFor="c-first"><input id="c-first" value={v.firstName} onChange={set("firstName")} className={inputCls} /></Field>
        <Field label="Nachname" htmlFor="c-last"><input id="c-last" value={v.lastName} onChange={set("lastName")} className={inputCls} /></Field>
        <Field label="E-Mail" htmlFor="c-email" required><input id="c-email" type="email" required value={v.email} onChange={set("email")} className={inputCls} /></Field>
        <Field label="Telefon" htmlFor="c-phone"><input id="c-phone" type="tel" value={v.phone} onChange={set("phone")} className={inputCls} /></Field>
        <Field label="Bezirk/PLZ" htmlFor="c-district"><input id="c-district" value={v.district} onChange={set("district")} placeholder="z. B. 1070 Neubau" className={inputCls} /></Field>
        <Field label="Kategorie" htmlFor="c-cat">
          <select id="c-cat" value={v.category} onChange={set("category")} className={inputCls}>
            {OUTREACH_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
          </select>
        </Field>
        <Field label="Website" htmlFor="c-web"><input id="c-web" value={v.website} onChange={set("website")} placeholder="https://" className={inputCls} /></Field>
        <Field label="Status" htmlFor="c-status">
          <select id="c-status" value={v.status} onChange={set("status")} className={inputCls}>
            {OUTREACH_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </Field>
        <Field label="Tags" htmlFor="c-tags" hint="Mit Komma getrennt, z. B. „Innenstadt, Messe“" className="sm:col-span-2"><input id="c-tags" value={v.tags} onChange={set("tags")} className={inputCls} /></Field>
        <Field label="Notiz" htmlFor="c-notes" className="sm:col-span-2">
          <textarea id="c-notes" rows={3} value={v.notes} onChange={set("notes")} className={`${inputCls} h-auto py-2`} />
        </Field>
      </div>
      <fieldset className="space-y-4 rounded-md border border-line p-4">
        <legend className="px-1 text-[14px] font-semibold text-ink">Rechtsgrundlage für E-Mails (§ 174 TKG)</legend>
        <p className="text-[13px] leading-relaxed text-ink-muted">
          Werbe-E-Mails brauchen in Österreich vorher eine Einwilligung – auch an Firmen. Ohne vollständige Rechtsgrundlage wird an diesen Kontakt nichts gesendet. Angebote an Hotels, Büros oder Lokale ohne Einwilligung: persönlich oder per Brief, nicht per Mail. Details: docs/OUTREACH.md, Abschnitt „Rechtliches“.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rechtsgrundlage" htmlFor="c-legal" className="sm:col-span-2" hint={isLegalBasis(v.legalBasis) ? LEGAL_BASIS_HINTS[v.legalBasis] : "Leer = kein Versand."}>
            <select id="c-legal" value={v.legalBasis} onChange={set("legalBasis")} className={inputCls}>
              <option value="">– keine (kein Versand)</option>
              {OUTREACH_LEGAL_BASES.map((b) => <option key={b} value={b}>{LEGAL_BASIS_LABELS[b]}</option>)}
            </select>
          </Field>
          <Field label="Einwilligung erteilt am / Kunde seit" htmlFor="c-consent-at"><input id="c-consent-at" type="date" value={v.consentAt} onChange={set("consentAt")} className={inputCls} /></Field>
          <Field label="ECG-Liste (RTR) geprüft am" htmlFor="c-ecg"><input id="c-ecg" type="date" value={v.ecgCheckedAt} onChange={set("ecgCheckedAt")} className={inputCls} /></Field>
          <Field label="Nachweis" htmlFor="c-consent-note" className="sm:col-span-2" hint="Wie und wo – z. B. „im Gespräch am Concierge-Desk, Visitenkarte“, „Kontaktformular“, „Bestellung BL-1234“.">
            <input id="c-consent-note" value={v.consentNote} onChange={set("consentNote")} maxLength={500} className={inputCls} />
          </Field>
        </div>
        <p className={legalBlock ? "text-[13px] font-semibold text-warn" : "text-[13px] font-semibold text-success"} role="status">
          {legalBlock ? `Kein Versand: ${legalBlock}.` : "Rechtsgrundlage vollständig – Versand möglich."}
        </p>
      </fieldset>
      {msg && <Banner tone={msg.ok ? "success" : "error"}>{msg.text}</Banner>}
      <button type="submit" disabled={pending} className={btnPrimary}>{pending ? "Wird gespeichert …" : contact ? "Speichern" : "Kontakt anlegen"}</button>
    </form>
  );
}

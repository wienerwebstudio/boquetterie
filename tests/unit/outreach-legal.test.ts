import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OutreachContact, OutreachSend, OutreachTemplate } from "@/types/outreach";
import { legalBlockReason, parseDay, parseLegalBasis } from "@/lib/outreach/legal";
import { sendDecision, unresolvedPlaceholders } from "@/lib/outreach/queue";
import { applyImport, parseCategory, previewImport } from "@/lib/outreach/import";
import { parseContactInput } from "@/lib/outreach/validate";
import { contactRows, EMPTY_FILTER, filterRows } from "@/lib/outreach/rows";
import { outreachContactsCsv } from "@/lib/outreach/csv";

vi.mock("server-only", () => ({}));

/* In-memory data documents instead of src/lib/cms.ts (for queueOutreach). */
const db = vi.hoisted(() => ({ contacts: [] as OutreachContact[], templates: [] as OutreachTemplate[], sends: [] as OutreachSend[] }));
vi.mock("@/lib/cms", () => ({
  getSettings: async () => ({
    brand: { name: "Blumora", claim: "", legalName: "", email: "office@blumora.at", phone: "", address: { street: "", zip: "", city: "", country: "AT" }, openingHours: [], social: {} },
    seo: { siteUrl: "https://blumora.at", defaultTitle: "", defaultDescription: "" },
  }),
  getOutreachContacts: async () => structuredClone(db.contacts),
  saveOutreachContacts: async (l: OutreachContact[]) => { db.contacts = structuredClone(l); },
  updateOutreachContact: async () => null,
  getOutreachTemplates: async () => structuredClone(db.templates),
  getOutreachSends: async () => structuredClone(db.sends),
  updateOutreachSends: async (fn: (l: OutreachSend[]) => OutreachSend[]) => { db.sends = fn(structuredClone(db.sends)); return db.sends; },
  getOutreachUnsubscribed: async () => [],
  saveOutreachUnsubscribed: async () => undefined,
}));
const sendMail = vi.hoisted(() => vi.fn(async () => ({ sent: true, provider: "smtp" as const, id: "1" })));
vi.mock("@/lib/mail", () => ({ sendMail, mailProvider: () => "smtp" }));
vi.mock("@/lib/uploads", () => ({ readOutreachFile: async () => null }));

import { queueOutreach } from "@/lib/outreach/service";

const TODAY = "2026-12-05";
const contact = (over: Partial<OutreachContact> = {}): OutreachContact => ({
  id: "c1", company: "Hotel X", salutation: "", firstName: "", lastName: "", email: "a@hotel.at", phone: "", district: "1010", category: "hotel", website: "",
  notes: "", status: "neu", tags: [], noteEntries: [], history: [], createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-01T00:00:00Z",
  ...over,
});
const send = (over: Partial<OutreachSend> = {}): OutreachSend => ({
  id: "s1", token: "tok_tok_tok_tok_1", batchId: "b", kind: "initial", contactId: "c1", email: "a@hotel.at", templateId: "t", templateName: "T",
  status: "queued", createdAt: "2026-12-05T08:00:00.000Z", scheduledFor: "2026-12-05T08:00:00.000Z", links: [], opens: 0, clicks: [],
  ...over,
});
const tpl = (over: Partial<OutreachTemplate> = {}): OutreachTemplate => ({
  id: "t1", name: "Hotel", category: "hotel", language: "de", subject: "Blumen für {Firma}", body: "{Anrede}\n\n[Shop](https://blumora.at)",
  attachments: [], createdAt: "", updatedAt: "", ...over,
});

describe("legal basis (§ 174 TKG)", () => {
  it("blocks contacts without a basis – the default for every existing contact", () => {
    expect(legalBlockReason(contact(), TODAY)).toMatch(/Keine Rechtsgrundlage/);
    expect(legalBlockReason(contact({ legalBasis: "irgendwas" as never }), TODAY)).toMatch(/Keine Rechtsgrundlage/);
  });

  it("needs date and proof for consent", () => {
    expect(legalBlockReason(contact({ legalBasis: "einwilligung" }), TODAY)).toMatch(/ohne Datum/);
    expect(legalBlockReason(contact({ legalBasis: "einwilligung", consentAt: "2026-12-01" }), TODAY)).toMatch(/ohne Nachweis/);
    expect(legalBlockReason(contact({ legalBasis: "einwilligung", consentAt: "2026-12-09", consentNote: "Gespräch" }), TODAY)).toMatch(/Zukunft/);
    expect(legalBlockReason(contact({ legalBasis: "einwilligung", consentAt: "2026-12-01", consentNote: "Gespräch am Concierge-Desk" }), TODAY)).toBeNull();
  });

  it("needs proof and an ECG-list check for existing customers", () => {
    expect(legalBlockReason(contact({ legalBasis: "bestandskunde", ecgCheckedAt: TODAY }), TODAY)).toMatch(/Nachweis/);
    expect(legalBlockReason(contact({ legalBasis: "bestandskunde", consentNote: "Bestellung BL-1" }), TODAY)).toMatch(/ECG/);
    expect(legalBlockReason(contact({ legalBasis: "bestandskunde", consentNote: "Bestellung BL-1", ecgCheckedAt: TODAY }), TODAY)).toBeNull();
  });

  it("limits press and purchasing requests to matching categories and needs the ECG check", () => {
    expect(legalBlockReason(contact({ legalBasis: "presse-themenvorschlag", ecgCheckedAt: TODAY }), TODAY)).toMatch(/passt nicht/);
    expect(legalBlockReason(contact({ legalBasis: "presse-themenvorschlag", category: "presse" }), TODAY)).toMatch(/ECG/);
    expect(legalBlockReason(contact({ legalBasis: "presse-themenvorschlag", category: "community", ecgCheckedAt: TODAY }), TODAY)).toBeNull();
    expect(legalBlockReason(contact({ legalBasis: "einkauf-partneranfrage", category: "hotel", ecgCheckedAt: TODAY }), TODAY)).toMatch(/passt nicht/);
    expect(legalBlockReason(contact({ legalBasis: "einkauf-partneranfrage", category: "florist", ecgCheckedAt: TODAY }), TODAY)).toBeNull();
  });

  it("parses dates and free-text bases", () => {
    expect(parseDay("5.12.2026")).toBe("2026-12-05");
    expect(parseDay("2026-12-05")).toBe("2026-12-05");
    expect(parseDay("2026-02-30")).toBe("");
    expect(parseDay("morgen")).toBe("");
    expect(parseLegalBasis("Einwilligung (Gespräch)")).toBe("einwilligung");
    expect(parseLegalBasis("Presse")).toBe("presse-themenvorschlag");
    expect(parseLegalBasis("Bestandskunde")).toBe("bestandskunde");
    expect(parseLegalBasis("Partneranfrage Einkauf")).toBe("einkauf-partneranfrage");
    expect(parseLegalBasis("weiß nicht")).toBeUndefined();
  });
});

describe("sending is blocked without a legal basis", () => {
  it("sendDecision skips the mail with the reason (also queued mails from before the gate)", () => {
    const d = sendDecision(send(), contact(), new Set(), TODAY);
    expect(d).toMatchObject({ send: false });
    expect(d.send === false && d.reason).toMatch(/Rechtsgrundlage/);
    expect(d.send === false && d.cancel).toBeFalsy();
    expect(sendDecision(send(), contact({ legalBasis: "einwilligung", consentAt: "2026-12-01", consentNote: "Formular" }), new Set(), TODAY)).toEqual({ send: true });
  });

  describe("queueOutreach", () => {
    beforeEach(() => {
      vi.stubEnv("ADMIN_SECRET", "s".repeat(32));
      db.sends = [];
      db.templates = [tpl()];
      db.contacts = [
        contact({ id: "ohne", email: "ohne@x.at" }),
        contact({ id: "mit", email: "mit@x.at", legalBasis: "einwilligung", consentAt: "2026-11-20", consentNote: "Gespräch am Concierge-Desk" }),
      ];
      sendMail.mockClear();
    });
    afterEach(() => vi.unstubAllEnvs());

    it("queues only contacts with a complete basis and names the others", async () => {
      const r = await queueOutreach({ templateId: "t1", contactIds: ["ohne", "mit"], scheduledFor: "2030-01-01T08:00:00.000Z", allowRecent: false });
      expect(r.queued).toBe(1);
      expect(db.sends.map((s) => s.contactId)).toEqual(["mit"]);
      expect(r.skipped).toEqual([expect.objectContaining({ id: "ohne", reason: expect.stringMatching(/Rechtsgrundlage/) })]);
      expect(sendMail).not.toHaveBeenCalled();
    });

    it("refuses templates that still contain draft placeholders", async () => {
      db.templates = [tpl({ body: "{Anrede}\n\nin Ihrem Artikel „[Artikeltitel]“ … [Shop](https://blumora.at)" })];
      const r = await queueOutreach({ templateId: "t1", contactIds: ["mit"], allowRecent: false });
      expect(r).toMatchObject({ ok: false, queued: 0 });
      expect(r.message).toContain("[Artikeltitel]");
      expect(db.sends).toEqual([]);
    });
  });

  it("detects bracket placeholders but not links", () => {
    expect(unresolvedPlaceholders({ subject: "Ergänzung zu „[Artikeltitel]“", body: "[…] und [Link](https://x.at)" })).toEqual(["[Artikeltitel]", "[…]"]);
    expect(unresolvedPlaceholders({ subject: "Hallo", body: "[blumora.at](https://blumora.at)" })).toEqual([]);
  });
});

describe("admin input, import, list and export", () => {
  it("contact form: keeps the basis, rejects malformed dates", () => {
    const ok = parseContactInput({ email: "a@b.at", legalBasis: "einwilligung", consentAt: "1.12.2026", consentNote: " Gespräch ", ecgCheckedAt: "" });
    expect(ok).toMatchObject({ ok: true, value: { legalBasis: "einwilligung", consentAt: "2026-12-01", consentNote: "Gespräch", ecgCheckedAt: undefined } });
    expect(parseContactInput({ email: "a@b.at", legalBasis: "egal" })).toMatchObject({ ok: true, value: { legalBasis: undefined } });
    expect(parseContactInput({ email: "a@b.at", consentAt: "gestern" })).toMatchObject({ ok: false });
    expect(parseContactInput({ email: "a@b.at", ecgCheckedAt: "2026-13-01" })).toMatchObject({ ok: false });
  });

  it("import maps the columns Rechtsgrundlage / Einwilligung am / Nachweis / ECG geprüft am", () => {
    const text = [
      "Firma;E-Mail;Kategorie;Rechtsgrundlage;Einwilligung am;Nachweis;ECG geprüft am",
      "Der Standard;redaktion@example.at;Zeitung;Presse;;;04.12.2026",
      "Hotel Y;y@example.at;Hotel;Einwilligung;01.12.2026;Visitenkarte;",
      "Hotel Z;z@example.at;Hotel;;;;",
    ].join("\n");
    const p = previewImport(text, [], []);
    expect(p.columns).toEqual(["company", "email", "category", "legalBasis", "consentAt", "consentNote", "ecgCheckedAt"]);
    expect(p.rows[0].draft).toMatchObject({ category: "presse", legalBasis: "presse-themenvorschlag", ecgCheckedAt: "2026-12-04" });
    expect(p.rows[1].draft).toMatchObject({ legalBasis: "einwilligung", consentAt: "2026-12-01", consentNote: "Visitenkarte" });
    expect(p.rows[2].draft).not.toHaveProperty("legalBasis");
    const { contacts } = applyImport([], p.rows, "skip", "2026-12-05T10:00:00Z", (() => { let n = 0; return () => `c${++n}`; })());
    expect(contacts.map((c) => legalBlockReason(c, TODAY))).toEqual([null, null, expect.stringMatching(/Keine Rechtsgrundlage/)]);
  });

  it("import update keeps a stored basis when the column is empty", () => {
    const existing = [contact({ email: "y@example.at", legalBasis: "einwilligung", consentAt: "2026-11-01", consentNote: "Gespräch" })];
    const p = previewImport("E-Mail;Rechtsgrundlage\ny@example.at;", existing, []);
    const { contacts } = applyImport(existing, p.rows, "update", "2026-12-05T10:00:00Z", () => "x");
    expect(contacts[0]).toMatchObject({ legalBasis: "einwilligung", consentAt: "2026-11-01", consentNote: "Gespräch" });
  });

  it("new categories for press, community, weddings and venues", () => {
    expect(parseCategory("Redaktion")).toBe("presse");
    expect(parseCategory("Magazin")).toBe("presse");
    expect(parseCategory("Expat-Community")).toBe("community");
    expect(parseCategory("Hochzeitsplanung")).toBe("hochzeit");
    expect(parseCategory("Eventlocation")).toBe("event");
    expect(parseCategory("Palais")).toBe("event");
  });

  it("list rows carry the block reason and can be filtered by it", () => {
    const rows = contactRows([contact({ id: "a" }), contact({ id: "b", email: "b@x.at", legalBasis: "einwilligung", consentAt: "2026-11-01", consentNote: "Formular" })], [], new Set(), TODAY);
    expect(rows.find((r) => r.id === "a")?.legalBlock).toMatch(/Rechtsgrundlage/);
    expect(rows.find((r) => r.id === "b")?.legalBlock).toBeNull();
    expect(filterRows(rows, { ...EMPTY_FILTER, legal: "fehlt" }).map((r) => r.id)).toEqual(["a"]);
    expect(filterRows(rows, { ...EMPTY_FILTER, legal: "ok" }).map((r) => r.id)).toEqual(["b"]);
  });

  it("CSV export has the legal columns", () => {
    const csv = outreachContactsCsv([contact({ legalBasis: "einwilligung", consentAt: "2026-11-01", consentNote: "Formular" })], [], new Set());
    const [head, row] = csv.replace(/^﻿/, "").split("\r\n");
    expect(head.endsWith("Rechtsgrundlage;Einwilligung am;Nachweis;ECG geprüft am")).toBe(true);
    expect(row.endsWith("Einwilligung liegt vor;2026-11-01;Formular;")).toBe(true);
  });
});

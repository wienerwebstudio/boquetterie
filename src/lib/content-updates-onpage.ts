import type { RichSection } from "@/types";

/**
 * On-page SEO for the German and English priority pages (2026-12-05, docs/seo/ONPAGE.md).
 *
 * - Express delivery in 1–2 hours and Sunday delivery – the strongest facts – now stand on the
 *   topic pages for "heute/same day", "Wochenende/Sonntag", "Blumenversand Wien", "send flowers to
 *   Vienna" and "from abroad" (before only in the FAQ and the home page snippet). Wording follows the
 *   owners' FAQ `f-express`, with the owners' qualifier "je nach Verfügbarkeit / subject to availability".
 * - One intent per URL: "/" = "Blumen bestellen & liefern lassen" (home title, H1 eyebrow),
 *   "/blumenversand-wien" = how it works / costs / delivery times, "/lieferung" = fees and times.
 * - Titles that were cut off in search results (over 60 characters with "| Blumora") are shortened.
 *
 * Every change carries the previous repository value: the migration "2026-12-05-seo-onpage" changes a
 * value only while it still equals that value, adds a section only while the page has no section with
 * the same heading (or about express, see `unless`), and adds FAQ ids only once – texts edited in the
 * admin stay untouched. The repository's content files already hold the result.
 */

export type FieldPath = "title" | "headline" | "intro" | "seo.title" | "seo.description";

export interface LandingOnpageUpdate {
  slug: string;
  /** [previous repository value, new value] */
  fields?: Partial<Record<FieldPath, [from: string, to: string]>>;
  /** Replaces a section only while it is still exactly `from`. */
  replaceSections?: { from: RichSection; to: RichSection }[];
  /** Inserted after the section with heading `after` (else appended), unless a section matches `unless` or has the same heading. */
  addSections?: { section: RichSection; after?: string; unless?: RegExp }[];
  /** Inserted after `after` (else appended), unless already present. */
  addFaqIds?: { id: string; after?: string }[];
}

const EXPRESS = /express/i;

export const LANDING_ONPAGE_UPDATES: Record<"de" | "en", LandingOnpageUpdate[]> = {
  de: [
    {
      slug: "blumenversand-wien",
      fields: {
        headline: ["Blumen liefern lassen in Wien.", "Blumenversand in Wien – so kommen deine Blumen an."],
        "seo.title": ["Blumenversand Wien – Blumen liefern lassen", "Blumenversand Wien: Ablauf, Kosten, Lieferzeit"],
        "seo.description": [
          "Blumen in Wien liefern lassen: von Hand gebundene Sträuße mit Wunschdatum und Zeitfenster. Lieferung in alle 23 Bezirke.",
          "Blumenversand in Wien: alle 23 Bezirke, Liefergebühr gratis, 4,90 € oder 7,90 €, Zeitfenster 9–22 Uhr – auch am selben Tag und am Sonntag.",
        ],
      },
      addSections: [
        {
          after: "Blumen in Wien verschicken – so geht’s",
          unless: EXPRESS,
          section: {
            heading: "Heute, express oder am Sonntag",
            paragraphs: [
              "Bestellst du Montag bis Samstag bis 18:30 Uhr oder sonntags bis 17:45 Uhr, kann der Strauß noch am selben Tag kommen, solange für die Adresse ein Zeitfenster frei ist. Das früheste Zeitfenster von heute ist in der Kasse mit „Express“ markiert: Lieferung in 1–2 Stunden ohne Aufpreis, je nach Verfügbarkeit. Mehr dazu unter [Blumen heute liefern](/blumen-heute-liefern-wien).",
              "Geliefert wird an allen sieben Tagen der Woche, auch am Sonntag – siehe [Blumen am Wochenende liefern](/blumen-am-wochenende-liefern).",
            ],
          },
        },
        {
          after: "Von Hand gebunden, direkt geliefert",
          section: {
            heading: "An Firmen, Hotels und Krankenhäuser",
            paragraphs: [
              "Gib im Checkout den Namen der Firma, des Hotels oder des Krankenhauses an und – wenn bekannt – Abteilung, Station oder Zimmernummer. Bei Firmen und Hotels wird an die Rezeption bzw. den Empfang zugestellt.",
              "Mehr dazu: [Blumen ins Büro liefern](/blumen-ins-buero-liefern), [Blumen ins Hotel liefern](/blumen-ins-hotel-liefern-wien) und [Blumen ins Krankenhaus liefern](/blumen-ins-krankenhaus-liefern-wien).",
            ],
          },
        },
      ],
      addFaqIds: [{ id: "f-today", after: "f-where" }, { id: "f-express", after: "f-today" }],
    },
    {
      slug: "blumen-heute-liefern-wien",
      fields: {
        "seo.title": ["Blumen heute liefern lassen in Wien", "Blumen heute & express liefern lassen in Wien"],
        "seo.description": [
          "Blumen am selben Tag in Wien: möglich, solange ein Zeitfenster frei ist. Mo–Sa bis 18:30 Uhr, So bis 17:45 Uhr bestellen.",
          "Blumen heute in Wien liefern lassen: Mo–Sa bis 18:30, So bis 17:45 Uhr bestellen. Express in 1–2 Stunden ohne Aufpreis, solange ein Fenster frei ist.",
        ],
      },
      addSections: [{
        after: "Bis wann du bestellen kannst",
        unless: EXPRESS,
        section: {
          heading: "Express in 1–2 Stunden",
          paragraphs: [
            "Eilt es? Bestell wie gewohnt und wähl in der Kasse das früheste Zeitfenster von heute – es ist mit „Express“ markiert. Dann kommt der Strauß je nach Verfügbarkeit in 1–2 Stunden, ohne Aufpreis.",
            "Das klappt, wenn du Montag bis Samstag bis 18:30 Uhr oder sonntags bis 17:45 Uhr bestellst und für die Adresse noch ein Zeitfenster frei ist. Ob Express heute noch geht, siehst du nach Eingabe der Postleitzahl – vor dem Bezahlen.",
          ],
        },
      }],
      addFaqIds: [{ id: "f-express", after: "f-today" }],
    },
    {
      slug: "blumen-am-wochenende-liefern",
      fields: {
        headline: ["Blumen am Samstag und Sonntag liefern lassen.", "Blumen am Sonntag und Samstag liefern lassen."],
        "seo.title": ["Blumen am Wochenende liefern – Wien", "Blumen am Sonntag liefern lassen in Wien"],
        "seo.description": [
          "Blumen am Samstag und Sonntag in Wien liefern lassen: stündliche Zeitfenster von 9 bis 22 Uhr, am selben Tag möglich, solange ein Fenster frei ist.",
          "Blumen am Sonntag und Samstag in Wien liefern lassen: Zeitfenster 9–22 Uhr, am selben Tag bei Bestellung bis 17:45 (Sa 18:30), wenn ein Fenster frei ist.",
        ],
      },
      replaceSections: [{
        from: {
          heading: "Feste, die auf einen Sonntag fallen",
          paragraphs: [
            "Muttertag, Vatertag und Ostersonntag sind immer Sonntage, und auch der Valentinstag fällt 2027 auf einen Sonntag. Weil wir sonntags liefern, kann der Strauß am Tag selbst ankommen. An solchen Tagen ist viel los – bestell früh, damit dein Zeitfenster frei ist.",
            "Ob an einzelnen Feiertagen geliefert wird, zeigt dir der Kalender: Tage ohne Lieferung sind ausgegraut.",
          ],
        },
        to: {
          heading: "Feste, die auf einen Sonntag fallen",
          paragraphs: [
            "[Muttertag](/muttertag-blumen-wien), [Vatertag](/vatertag-blumen) und Ostersonntag sind immer Sonntage, und auch der [Valentinstag](/valentinstag-blumen-wien) fällt 2027 auf einen Sonntag. Weil wir sonntags liefern, kann der Strauß am Tag selbst ankommen. An solchen Tagen ist viel los – bestell früh, damit dein Zeitfenster frei ist.",
            "Ob an einzelnen Feiertagen geliefert wird, zeigt dir der Kalender: Tage ohne Lieferung sind ausgegraut.",
          ],
        },
      }],
      addSections: [{
        after: "Samstag und Sonntag",
        unless: EXPRESS,
        section: {
          heading: "Express auch am Sonntag",
          paragraphs: [
            "Auch am Wochenende gibt es die Express-Lieferung in 1–2 Stunden ohne Aufpreis, je nach Verfügbarkeit: Bestell sonntags bis 17:45 Uhr oder samstags bis 18:30 Uhr und wähl in der Kasse das früheste Zeitfenster von heute – es ist mit „Express“ markiert.",
          ],
        },
      }],
      addFaqIds: [{ id: "f-express", after: "f-today" }],
    },
    {
      slug: "blumen-zum-geburtstag",
      fields: { "seo.title": ["Geburtstagsblumen verschicken in Wien – Ablauf, Zeitfenster und Kosten", "Geburtstagsblumen verschicken: Ablauf & Kosten"] },
    },
    {
      slug: "rosen-liefern",
      fields: { "seo.title": ["Rosen liefern lassen in Wien – Ablauf, Zeitfenster und Kosten", "Rosen liefern lassen in Wien – so geht’s"] },
    },
  ],
  en: [
    {
      slug: "same-day-flower-delivery-vienna",
      fields: {
        "seo.description": [
          "Same-day flower delivery in Vienna: order Mon–Sat by 18:30, Sun by 17:45, while time slots are free. Hand-tied bouquets, delivered by courier.",
          "Same-day flower delivery in Vienna, Sundays included: order by 18:30 (Sun 17:45). Express in 1–2 hours at no extra cost, while a slot is free.",
        ],
      },
      addSections: [
        {
          after: "Order deadlines",
          unless: EXPRESS,
          section: {
            heading: "Express delivery in 1–2 hours",
            paragraphs: [
              "In a hurry? Order as usual and choose today's earliest time slot at checkout – it's marked “Express”. Your bouquet then arrives within 1–2 hours, at no extra cost, subject to availability.",
              "Express works when you order Monday to Saturday by 18:30 or on Sundays by 17:45 (Vienna time) and a slot is still free for the address. Enter the postcode to see whether express is still possible today – before you pay.",
            ],
          },
        },
        {
          after: "Express delivery in 1–2 hours",
          unless: /sunday flower delivery/i,
          section: {
            heading: "Sunday flower delivery in Vienna",
            paragraphs: [
              "We deliver on Sundays too, with one-hour time slots between 9:00 and 22:00. For delivery on the same Sunday, order by 17:45.",
              "[Mother's Day](/mothers-day-flowers-vienna) is always on a Sunday, and in 2027 [Valentine's Day](/valentines-day-flowers-vienna) falls on a Sunday as well – order early on such days so your preferred slot is still free.",
            ],
          },
        },
      ],
      addFaqIds: [{ id: "f-express", after: "f-today" }],
    },
    {
      slug: "send-flowers-from-abroad",
      fields: {
        headline: ["Send flowers to Vienna from the UK, the USA or anywhere else.", "Send flowers to Vienna from anywhere in the world."],
        "seo.title": ["Send Flowers to Vienna from the UK or USA", "Send Flowers to Vienna from Abroad"],
      },
      replaceSections: [{
        from: {
          heading: "Ordering from the UK or the USA",
          paragraphs: [
            "The whole shop, the checkout and your order e-mails are in English. Prices are in euros, and you can pay by credit or debit card, Apple Pay, Google Pay, Klarna or eps – international cards work too.",
            "All you need is the recipient's address in Vienna. Enter the postcode (Vienna postcodes run from 1010 to 1230) and you'll see straight away which delivery days and time slots are available, and what delivery to that district costs.",
          ],
        },
        to: {
          heading: "Ordering from abroad",
          paragraphs: [
            "The whole shop, the checkout and your order e-mails are in English. Prices are in euros, and you can pay by credit or debit card, Apple Pay, Google Pay, Klarna or eps – international cards work too.",
            "All you need is the recipient's address in Vienna. Enter the postcode (Vienna postcodes run from 1010 to 1230) and you'll see straight away which delivery days and time slots are available, and what delivery to that district costs.",
          ],
        },
      }],
      addSections: [
        {
          after: "Mind the time difference",
          unless: EXPRESS,
          section: {
            heading: "Today, on a Sunday or within 1–2 hours",
            paragraphs: [
              "We deliver on all seven days of the week, Sundays included. For same-day delivery, order by 18:30 Vienna time (Sundays by 17:45). Today's earliest slot is marked “Express” at checkout: delivery within 1–2 hours at no extra cost, subject to availability.",
            ],
          },
        },
        {
          after: "Today, on a Sunday or within 1–2 hours",
          unless: /whatsapp/i,
          section: {
            heading: "In your language, with a real person on WhatsApp",
            paragraphs: [
              "Besides English and German, the shop is available in many other languages – pick yours in the language menu. Questions before or after you order? Message us on WhatsApp and you'll get a personal reply.",
            ],
          },
        },
      ],
      addFaqIds: [{ id: "f-today", after: "f-payment" }, { id: "f-express", after: "f-today" }],
    },
    {
      slug: "send-flowers-vienna",
      replaceSections: [{
        from: {
          heading: "Need it today?",
          paragraphs: ["Same-day delivery in Vienna is possible for orders placed by 18:30 (Sundays by 17:45), as long as a time slot is still free for the address. You'll see the earliest possible slot once you've entered the postcode."],
        },
        to: {
          heading: "Need it today? Express in 1–2 hours",
          paragraphs: [
            "Same-day delivery in Vienna is possible for orders placed by 18:30 (Sundays by 17:45), as long as a time slot is still free for the address. You'll see the earliest possible slot once you've entered the postcode.",
            "Today's earliest slot is marked “Express” at checkout: your bouquet arrives within 1–2 hours, at no extra cost, subject to availability. More on [same-day flower delivery in Vienna](/same-day-flower-delivery-vienna).",
          ],
        },
      }],
      addFaqIds: [{ id: "f-today", after: "f-where" }, { id: "f-express", after: "f-today" }],
    },
  ],
};

/** Other documents: [previous repository value, new value] per dotted path. */
export const ONPAGE_FIELD_UPDATES = {
  /** German home page H1 (the hero eyebrow): the home page targets "Blumen … liefern lassen", /blumenversand-wien keeps "Blumenversand". */
  homepage: { "hero.eyebrow": ["Blumenversand in ganz Wien", "Blumen liefern lassen in ganz Wien"] },
  /** `/lieferung` (German page list, slug "lieferung"): fees and delivery times instead of the home page's keyword. */
  lieferung: {
    title: ["Lieferung & Versand", "Lieferung in Wien: Kosten, Tage und Zeitfenster"],
    "seo.title": ["Lieferung & Versand – Blumen liefern lassen in Wien", "Lieferkosten & Lieferzeiten in Wien"],
    "seo.description": [
      "Liefergebiete, Lieferkosten, Liefertage und Zeitfenster für Blumenlieferungen in Wien.",
      "Lieferkosten und Lieferzeiten in Wien: alle 23 Bezirke, gratis, 4,90 € oder 7,90 €, stündliche Zeitfenster 9–22 Uhr an allen sieben Tagen.",
    ],
  },
  /** Occasion "geburtstag" (German): title was cut off (61 characters with the brand). */
  occasionGeburtstag: { "seo.title": ["Blumen zum Geburtstag – Geburtstagssträuße für Wien", "Geburtstagsblumen Wien – Sträuße bestellen"] },
  /** English translation document. */
  "i18n-en": {
    "pages.lieferung.title": ["Delivery & shipping", "Delivery in Vienna: fees, days and time slots"],
    "pages.lieferung.seo.title": ["Delivery – Flower Delivery in Vienna, Austria", "Delivery Areas, Fees & Times in Vienna"],
    "categories.alle.seo.title": ["Order Flowers Online for Delivery in Vienna, Austria", "Order Flowers Online – Delivery in Vienna, Austria"],
  },
} satisfies Record<string, Record<string, [string, string]>>;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Sets the dotted paths whose current value still equals `from`. Same object when nothing changed. */
export function withFieldUpdates<T>(doc: T, updates: Partial<Record<string, [string, string]>>): T {
  let next: unknown = doc;
  for (const [path, pair] of Object.entries(updates)) {
    if (!pair) continue;
    const keys = path.split(".");
    const walk = (node: unknown, i: number): unknown => {
      if (!isObj(node)) return node;
      const child = node[keys[i]];
      if (i === keys.length - 1) return child === pair[0] ? { ...node, [keys[i]]: pair[1] } : node;
      const r = walk(child, i + 1);
      return r === child ? node : { ...node, [keys[i]]: r };
    };
    next = walk(next, 0);
  }
  return next as T;
}

function insertAfter<T>(list: T[], item: T, at: number): T[] {
  return at >= 0 ? [...list.slice(0, at + 1), item, ...list.slice(at + 1)] : [...list, item];
}

/** Applies one update to one stored topic page; same object when nothing changed. */
export function applyLandingOnpageUpdate(page: Obj, u: LandingOnpageUpdate): Obj {
  if (page.slug !== u.slug) return page;
  let next = withFieldUpdates(page, u.fields ?? {});
  let sections = Array.isArray(next.sections) ? (next.sections as RichSection[]) : null;
  if (sections) {
    const before = sections;
    for (const { from, to } of u.replaceSections ?? []) {
      const at = sections.findIndex((s) => sameJson(s, from));
      if (at >= 0) sections = sections.map((s, i) => (i === at ? structuredClone(to) : s));
    }
    for (const { section, after, unless } of u.addSections ?? []) {
      const exists = sections.some((s) => s.heading === section.heading || (unless && unless.test(s.heading ?? "")));
      if (!exists) sections = insertAfter(sections, structuredClone(section), sections.findIndex((s) => s.heading === after));
    }
    if (sections !== before) next = { ...next, sections };
  }
  if (Array.isArray(next.faqIds)) {
    let ids = next.faqIds as string[];
    const before = ids;
    for (const { id, after } of u.addFaqIds ?? []) if (!ids.includes(id)) ids = insertAfter(ids, id, after ? ids.indexOf(after) : -1);
    if (ids !== before) next = { ...next, faqIds: ids };
  }
  return next;
}

/** A stored topic page list (`landing-pages` / `landing-pages-en`); same list when nothing changed. */
export function withLandingOnpageUpdates<T>(doc: T, locale: "de" | "en"): T {
  if (!Array.isArray(doc)) return doc;
  let changed = false;
  const next = doc.map((p) => {
    if (!isObj(p)) return p;
    const u = LANDING_ONPAGE_UPDATES[locale].find((x) => x.slug === p.slug);
    const r = u ? applyLandingOnpageUpdate(p, u) : p;
    if (r !== p) changed = true;
    return r;
  });
  return (changed ? next : doc) as T;
}

/** A list document (pages, occasions): the field updates for the item with `slug`. */
export function withItemFieldUpdates<T>(doc: T, slug: string, updates: Record<string, [string, string]>): T {
  if (!Array.isArray(doc)) return doc;
  let changed = false;
  const next = doc.map((p) => {
    if (!isObj(p) || p.slug !== slug) return p;
    const r = withFieldUpdates(p, updates);
    if (r !== p) changed = true;
    return r;
  });
  return (changed ? next : doc) as T;
}

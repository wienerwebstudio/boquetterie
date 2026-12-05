import type { OutreachTemplate } from "@/types/outreach";

/**
 * Starter templates, seeded once into `outreach-templates` (then freely editable); later
 * additions reach an existing list via `missingStarterTemplates` (admin button).
 *
 * Only facts that are true for Blumora (content/faqs.json, the Firmenkunden page,
 * content/delivery-zones.json, settings): delivery to all 23 Vienna districts,
 * Monday–Sunday, one-hour windows 9–22, same day for orders until 18:30 (Sundays
 * 17:45) while a window is free, hand-tied by a Vienna partner florist for each
 * order, courier straight to the address. No prices, discounts, billing terms,
 * volumes, references or guarantees – those are offered as a conversation.
 */

type Starter = Omit<OutreachTemplate, "createdAt" | "updatedAt" | "attachments"> & { attachments?: OutreachTemplate["attachments"] };

const STARTERS: Starter[] = [
  {
    id: "tpl_partner_florist",
    name: "Partneranfrage Florist",
    category: "florist",
    language: "de",
    subject: "Partnerschaft mit Blumora – Aufträge für {Firma} in Wien",
    headline: "Ihre Floristik, unsere Bestellungen aus ganz Wien.",
    body: `{Anrede}

wir sind Blumora, ein Blumenversand nur für Wien. Kundinnen und Kunden bestellen bei uns online, wir liefern in alle 23 Bezirke – Montag bis Sonntag, in einstündigen Zeitfenstern zwischen 9 und 22 Uhr. Jeder Strauß wird für die einzelne Bestellung von einer Wiener Partner-Floristik gebunden.

Für unser Netz suchen wir weitere Floristiken, die verbindlich mit uns zusammenarbeiten möchten – und {Firma} würde sehr gut dazu passen.

**So läuft eine Zusammenarbeit ab:**
- Sie bekommen jeden Auftrag per E-Mail: mit Foto des Straußes, Größe, Abholzeit und allen Details.
- Mit einem Klick bestätigen Sie, dass Sie den Auftrag übernehmen.
- Unser Kurier holt den fertigen Strauß bei Ihnen ab und bringt ihn direkt zur Empfängerin oder zum Empfänger.
- Bestellung, Bezahlung und Zustellung organisieren wir – Sie konzentrieren sich aufs Binden.

Konditionen, Sortiment und Abholzeiten besprechen wir gerne persönlich mit Ihnen – bei Ihnen im Geschäft oder am Telefon, wie es Ihnen lieber ist.

Hätten Sie in den nächsten Tagen kurz Zeit? Antworten Sie einfach auf diese E-Mail. Unseren Shop finden Sie unter [blumora.at](https://blumora.at).`,
    starter: true,
  },
  {
    id: "tpl_b2b_bestattung",
    name: "B2B Bestattungshaus",
    category: "bestattung",
    language: "de",
    subject: "Trauerfloristik in ganz Wien – für die Familien von {Firma}",
    headline: "Blumen zum Abschied, mit Ruhe und Sorgfalt.",
    body: `{Anrede}

wir sind Blumora, ein Blumenversand für Wien. Wir möchten uns Ihnen kurz vorstellen, weil Angehörige in Ihrem Haus oft auch nach Blumen für den Abschied fragen.

Bei uns gibt es Trauerkränze und Trauerbuketts in mehreren Größen. Jedes Stück bindet eine Wiener Partner-Floristik frisch für die einzelne Bestellung, ein Kurier bringt es direkt an die gewünschte Adresse.

- Lieferung in alle 23 Wiener Bezirke, Montag bis Sonntag
- Einstündige Zeitfenster zwischen 9 und 22 Uhr
- Bestellungen bis 18:30 Uhr (sonntags bis 17:45 Uhr) liefern wir noch am selben Tag, solange ein Zeitfenster frei ist

Ob eine Zustellung an eine bestimmte Aufbahrungshalle möglich ist, klären wir gerne im Einzelfall. Und ob und wie eine Zusammenarbeit mit {Firma} sinnvoll ist, besprechen wir gerne in einem kurzen Gespräch.

Wenn Sie mögen, antworten Sie einfach auf diese E-Mail. Unsere Trauerfloristik finden Sie unter [blumora.at/blumen/trauer](https://blumora.at/blumen/trauer).`,
    starter: true,
  },
  {
    id: "tpl_b2b_hotel",
    name: "B2B Hotel",
    category: "hotel",
    language: "de",
    subject: "Blumen für {Firma} – frisch gebunden, in ganz Wien geliefert",
    headline: "Blumen für Ihre Gäste und Ihr Haus.",
    body: `{Anrede}

wir sind Blumora, ein Blumenversand für Wien, und möchten {Firma} gerne als Partner für Blumen gewinnen.

**Wobei wir Sie unterstützen können:**
- **Für Ihre Gäste:** ein Strauß zum Geburtstag, zum Hochzeitstag oder als Willkommen im Zimmer – zugestellt an Ihre Rezeption, im gewünschten einstündigen Zeitfenster zwischen 9 und 22 Uhr.
- **Für Ihr Haus:** regelmäßig frische Blumen für Lobby oder Empfang. Ob und in welchem Rhythmus das bei Ihnen möglich ist, klären wir gerne gemeinsam.
- **Für Veranstaltungen:** Blumen für Feiern und Events in Wien – auf Anfrage.

Jeder Strauß wird von einer Wiener Partner-Floristik frisch gebunden und per Kurier direkt geliefert, Montag bis Sonntag. Bestellungen bis 18:30 Uhr (sonntags bis 17:45 Uhr) kommen noch am selben Tag, solange ein Zeitfenster frei ist.

Gerne besprechen wir, wie eine Zusammenarbeit für {Firma} aussehen könnte – auch Bestellweg und Abrechnung. Antworten Sie einfach auf diese E-Mail. Mehr über uns: [blumora.at/firmenkunden](https://blumora.at/firmenkunden).`,
    starter: true,
  },
  {
    id: "tpl_b2b_buero",
    name: "B2B Büro & Firmen",
    category: "buero",
    language: "de",
    subject: "Blumen für {Firma} – fürs Büro, für Kunden und fürs Team",
    headline: "Blumen fürs Büro, für Kunden und fürs Team.",
    body: `{Anrede}

wir sind Blumora, ein Blumenversand für Wien. Für Unternehmen wie {Firma} liefern wir Blumen dorthin, wo sie Freude machen – an den Empfang, ins Büro oder direkt zu Ihren Kundinnen und Kunden.

**Wofür Firmen uns anfragen:**
- Regelmäßig frische Blumen für Empfang oder Besprechungsraum – Rhythmus und Umfang klären wir gemeinsam.
- Geschenke für Mitarbeitende und Kund:innen: zum Jubiläum, Geburtstag, Abschied oder als Danke – auch an mehrere Adressen in Wien.
- Blumen für Eröffnungen, Feiern und Veranstaltungen.

Wir liefern in alle 23 Wiener Bezirke, Montag bis Sonntag, in einstündigen Zeitfenstern zwischen 9 und 22 Uhr. Jeder Strauß wird von einer Wiener Partner-Floristik frisch gebunden und per Kurier direkt zugestellt. Einzelne Sträuße können Sie jederzeit online bestellen und dabei den Firmennamen angeben.

Gerne besprechen wir, was für {Firma} passt – auch, wie Bestellung und Abrechnung bei mehreren Lieferungen am einfachsten laufen. Antworten Sie einfach auf diese E-Mail oder schauen Sie auf [blumora.at/firmenkunden](https://blumora.at/firmenkunden) vorbei.`,
    starter: true,
  },
  {
    id: "tpl_b2b_restaurant",
    name: "B2B Restaurant & Café",
    category: "restaurant",
    language: "de",
    subject: "Frische Blumen für {Firma}",
    headline: "Frische Blumen für Ihre Tische und Ihre Gäste.",
    body: `{Anrede}

wir sind Blumora, ein Blumenversand für Wien – und wir lieben Lokale, in denen frische Blumen auf dem Tisch stehen.

**Was wir {Firma} anbieten können:**
- Regelmäßig frische Blumen für Tische, Bar oder Eingang – ob und in welchem Rhythmus das bei Ihnen möglich ist, klären wir gerne gemeinsam.
- Blumen für Feiern, Eröffnungen und besondere Abende in Ihrem Lokal – auf Anfrage.
- Einzelne Sträuße, zum Beispiel als Überraschung für Stammgäste, bestellen Sie einfach online.

Jeder Strauß wird von einer Wiener Partner-Floristik frisch gebunden und per Kurier direkt geliefert – in alle 23 Bezirke, Montag bis Sonntag, in einstündigen Zeitfenstern zwischen 9 und 22 Uhr.

Gerne besprechen wir in einem kurzen Gespräch, was zu {Firma} passt. Antworten Sie einfach auf diese E-Mail. Mehr über uns: [blumora.at](https://blumora.at).`,
    starter: true,
  },
  {
    id: "tpl_followup",
    name: "Nachfass-Mail (kurz)",
    category: "nachfassen",
    language: "de",
    subject: "Kurze Nachfrage – Blumora",
    body: `{Anrede}

vor ein paar Tagen haben wir Ihnen geschrieben und wollten nur kurz nachfragen, ob unsere Nachricht angekommen ist.

Falls eine Zusammenarbeit mit Blumora für {Firma} interessant ist, besprechen wir gerne alles Weitere – per E-Mail, am Telefon oder persönlich. Eine kurze Antwort auf diese E-Mail genügt.

Und falls es gerade nicht passt: kein Problem, dann melden wir uns nicht wieder.`,
    starter: true,
  },
  {
    id: "tpl_b2b_hotel_en",
    name: "B2B Hotel (English)",
    category: "hotel",
    language: "en",
    subject: "Fresh flowers for {Firma} – hand-tied and delivered across Vienna",
    headline: "Flowers for your guests and your house.",
    body: `{Anrede}

we are Blumora, a flower delivery service for Vienna, and we would love to work with {Firma}.

**How we can help:**
- **For your guests:** a bouquet for a birthday, an anniversary or as a welcome in the room – delivered to your reception in the one-hour window you choose between 9 am and 10 pm.
- **For your house:** fresh flowers for the lobby or reception on a regular basis. Whether and how often this is possible for you is something we are happy to work out together.
- **For events:** flowers for celebrations and events in Vienna – on request.

Every bouquet is hand-tied by a Viennese partner florist and taken straight to the address by courier, Monday to Sunday. Orders placed by 6:30 pm (Sundays by 5:45 pm) arrive the same day while a delivery window is free.

We would be glad to talk about what a collaboration could look like for {Firma}, including how ordering and billing would work. Simply reply to this e-mail. More about us: [blumora.at/en/business](https://blumora.at/en/business).`,
    starter: true,
  },
  {
    id: "tpl_b2b_buero_en",
    name: "B2B Office & Companies (English)",
    category: "buero",
    language: "en",
    subject: "Flowers for {Firma} – for the office, clients and the team",
    headline: "Flowers for the office, your clients and your team.",
    body: `{Anrede}

we are Blumora, a flower delivery service for Vienna. For companies like {Firma} we deliver flowers where they make people happy – to the reception, into the office or straight to your clients.

**What companies ask us for:**
- Fresh flowers for the reception or meeting rooms on a regular basis – we agree rhythm and scope together.
- Gifts for employees and clients: for anniversaries, birthdays, farewells or as a thank-you – also to several addresses in Vienna.
- Flowers for openings, celebrations and events.

We deliver to all 23 districts of Vienna, Monday to Sunday, in one-hour windows between 9 am and 10 pm. Every bouquet is hand-tied by a Viennese partner florist and delivered directly by courier. Single bouquets can be ordered online at any time, with your company name at checkout.

We would be happy to discuss what suits {Firma} – including the easiest way to order and settle several deliveries. Simply reply to this e-mail or visit [blumora.at/en/business](https://blumora.at/en/business).`,
    starter: true,
  },
];

/**
 * PR and network drafts V1–V7 from docs/seo/OUTREACH-LISTEN.md (Off-Page OP-11): editorial
 * suggestions, community and expat media, hotel concierge, wedding planners, event venues.
 * Same fact rules as above, plus the owner's facts (25 languages, WhatsApp service, express
 * within 1–2 hours depending on availability – no surcharge per FAQ f-express – deliveries to
 * hotels, restaurants and hospitals). Everything only the owners can fill in stays in `[…]`
 * brackets: the tool refuses to queue or send a template while such a bracket is left
 * (`unresolvedPlaceholders` in queue.ts), so these drafts cannot go out half-finished. Who may be
 * mailed at all is decided per contact by the legal basis (src/lib/outreach/legal.ts).
 */
const PR_DRAFTS: Starter[] = [
  {
    id: "tpl_pr_ratgeber",
    name: "Entwurf V1: Ratgeberliste – Aufnahme anfragen",
    category: "presse",
    language: "de",
    subject: "Ergänzung zu „[Artikeltitel]“ – Blumen in Wien auch sonntags und abends liefern lassen",
    body: `{Anrede}

in Ihrem Artikel „[Artikeltitel]“ stellen Sie Wiener Blumengeschäfte vor – eine schöne Übersicht. Eine Frage, die Leserinnen und Leser oft haben, beantwortet die Liste noch nicht ganz: Wo bekomme ich in Wien Blumen **geliefert**, wenn es schnell gehen muss oder Sonntag ist?

Wir sind Blumora, ein Online-Blumenversand nur für Wien:
- Lieferung in alle 23 Bezirke, Montag bis Sonntag, in einstündigen Zeitfenstern zwischen 9 und 22 Uhr
- Bestellungen bis 18:30 Uhr (sonntags bis 17:45 Uhr) kommen noch am selben Tag, solange ein Fenster frei ist – je nach Verfügbarkeit auch als Express in 1–2 Stunden ohne Aufpreis
- jeder Strauß wird von einer Wiener Partner-Floristik frisch gebunden
- der Shop ist in 25 Sprachen bestellbar – auch für Menschen, die aus dem Ausland Blumen nach Wien schicken

Falls Sie den Artikel aktualisieren und das für Ihre Leser:innen passt, freuen wir uns über eine Erwähnung. Fotos und Fakten schicken wir gerne, vieles steht auch unter [blumora.at/presse](https://blumora.at/presse). Und falls nicht: danke fürs Lesen!`,
    starter: true,
  },
  {
    id: "tpl_pr_presse",
    name: "Entwurf V2: Presse – Themenvorschlag",
    category: "presse",
    language: "de",
    subject: "Themenvorschlag: Wiener Blumenversand bestellt man in 25 Sprachen",
    body: `{Anrede}

ein Themenvorschlag für {Firma}: Blumora ist ein Blumenversand, der nur in Wien liefert – aber in 25 Sprachen bestellt wird. [Gründungsdatum und Gründer:in – Freigabe der Inhaber] Seit wenigen Wochen ist der Shop unter blumora.at online [optional, nur nach rechtlicher Freigabe: „vorher bloomery.at“], zahlende Kundinnen und Kunden kommen aus mehreren Ländern.

Was dahintersteckt:
- Lieferung in alle 23 Bezirke, Montag bis Sonntag, Zeitfenster bis 22 Uhr; Express in 1–2 Stunden, wenn ein Fenster frei ist
- jede Bestellung wird von einer Wiener Partner-Floristik frisch gebunden und per Kurier zugestellt
- persönlicher Kundenservice per WhatsApp, Lieferung auch in Hotels, Restaurants und Krankenhäuser
- [optional, nur mit ausdrücklicher Freigabe der Inhaber: Kennzahlen zu Bestellungen über ChatGPT und aus nicht-deutschen Shopversionen – sonst Zeile löschen]

Gerne erzählt [Name, Funktion] mehr dazu – am Telefon oder bei uns. Fakten und Logo: [blumora.at/presse](https://blumora.at/presse).`,
    starter: true,
  },
  {
    id: "tpl_pr_presse_en",
    name: "Entwurf V2-EN: Press pitch (English)",
    category: "presse",
    language: "en",
    subject: "Story idea: a Vienna-only flower delivery you can order in 25 languages",
    body: `{Anrede}

a story idea for {Firma}: Blumora is a flower delivery service that only delivers in Vienna – but customers order in 25 languages. [Founding date and founder – owner approval] The shop has been online at blumora.at for a few weeks [optional, only after legal approval: "formerly bloomery.at"], with paying customers from several countries.

- delivery to all 23 districts, Monday to Sunday, one-hour windows until 10 pm; express within 1–2 hours when a window is free
- every bouquet is hand-tied by a Viennese partner florist and delivered by courier
- personal customer service on WhatsApp; deliveries to hotels, restaurants and hospitals

[Name, role] would be happy to talk. Facts and logo: [blumora.at/en/press](https://blumora.at/en/press).`,
    starter: true,
  },
  {
    id: "tpl_pr_community",
    name: "Entwurf V3: Communitymedien",
    category: "community",
    language: "de",
    subject: "Blumen in Wien bestellen – jetzt auch auf [Sprache]",
    body: `{Anrede}

viele Ihrer Leserinnen und Leser haben Familie und Freunde in Wien – oder leben hier und möchten jemandem in Wien eine Freude machen. Bei Blumora kann man Blumen für ganz Wien auf [Sprache] bestellen: Den Shop gibt es in 25 Sprachen, bezahlt wird sicher online, und unser Kundenservice antwortet persönlich per WhatsApp.

Geliefert wird in alle 23 Bezirke, auch sonntags, in einstündigen Zeitfenstern zwischen 9 und 22 Uhr. Gebunden wird jeder Strauß frisch von einer Wiener Partner-Floristik.

Wenn das ein Thema für {Firma} ist – etwa als Service-Beitrag vor [Muttertag/Feiertag] – erzählen wir gerne mehr und schicken Fotos. Die [Sprache]-Version des Shops: [URL der Sprachversion].

[Übersetzung in die Sprache des Mediums nur von Muttersprachler:in prüfen lassen – diese Zeile dann löschen]`,
    starter: true,
  },
  {
    id: "tpl_pr_expat_en",
    name: "Entwurf V4: Expat organisation (English)",
    category: "community",
    language: "en",
    subject: "A tip for newcomers: sending flowers across Vienna in English",
    body: `{Anrede}

many members of {Firma} arrive in Vienna without knowing where to order flowers for a colleague, a neighbour or a hospital visit – or want to send flowers to someone in Vienna while travelling.

Blumora is a Vienna-only flower delivery service with a shop in 25 languages, including English. We deliver to all 23 districts, Monday to Sunday, in one-hour windows between 9 am and 10 pm; orders by 6:30 pm (Sundays 5:45 pm) still arrive the same day while a window is free. Every bouquet is hand-tied by a Viennese partner florist, payment is online, and our customer service answers personally on WhatsApp.

If a short "how to send flowers in Vienna" note would be useful for your newsletter or welcome information, we would be glad to write it – no advertising, just the practical facts. Our English page for senders abroad: [blumora.at/en/send-flowers-from-abroad](https://blumora.at/en/send-flowers-from-abroad).`,
    starter: true,
  },
  {
    id: "tpl_hotel_concierge_en",
    name: "Entwurf V5: Hotel concierge (English)",
    category: "hotel",
    language: "en",
    subject: "Flowers for your guests – delivered to your reception in the window you choose",
    body: `{Anrede}

when a guest asks your concierge team for flowers – a birthday, an anniversary, a welcome in the room – Blumora can deliver to your reception anywhere in Vienna, Monday to Sunday, in the one-hour window you choose between 9 am and 10 pm. Orders by 6:30 pm (Sundays 5:45 pm) arrive the same day while a window is free, and depending on availability we deliver as express within 1–2 hours at no extra charge.

Every bouquet is hand-tied by a Viennese partner florist. Guests can also order themselves in 25 languages. For quick questions, our team answers personally on WhatsApp.

How it works for hotels: [blumora.at/en/flowers-for-hotel-guests-vienna](https://blumora.at/en/flowers-for-hotel-guests-vienna). How ordering and billing could work for {Firma} is something we would be glad to discuss in person.`,
    starter: true,
  },
  {
    id: "tpl_hochzeit",
    name: "Entwurf V6: Hochzeitsplanung",
    category: "hochzeit",
    language: "de",
    subject: "Sträuße für Ihre Brautpaare und ihre Gäste – in ganz Wien, auch sonntags",
    body: `{Anrede}

Ihre Paare – gerade die aus dem Ausland – bekommen rund um die Hochzeit viele Blumengrüße: von Gästen, die nicht anreisen können, als Willkommen im Hotel oder als Dank an die Eltern. Bei Blumora bestellen sie selbst in 25 Sprachen, wir liefern an Hotel oder Location in ganz Wien, Montag bis Sonntag, im gewünschten Stundenfenster zwischen 9 und 22 Uhr.

Jeder Strauß wird von einer Wiener Partner-Floristik frisch gebunden. Wenn Sie Ihren Paaren einen unkomplizierten Tipp für Blumengrüße geben möchten, freuen wir uns. Gerne zeigen wir Ihnen alles persönlich.`,
    starter: true,
  },
  {
    id: "tpl_hochzeit_en",
    name: "Entwurf V6-EN: Wedding planners (English)",
    category: "hochzeit",
    language: "en",
    subject: "Flowers for your couples and their guests – anywhere in Vienna, also on Sundays",
    body: `{Anrede}

your couples – especially those from abroad – receive many flower greetings around the wedding: from guests who cannot travel, as a welcome at the hotel or as a thank-you to the parents. With Blumora, they and their guests order in 25 languages and we deliver to the hotel or venue anywhere in Vienna, Monday to Sunday, in the one-hour window they choose between 9 am and 10 pm.

Every bouquet is hand-tied by a Viennese partner florist. If you would like to give your couples an easy tip for flower greetings, we would be delighted – and happy to show you everything in person.`,
    starter: true,
  },
  {
    id: "tpl_event",
    name: "Entwurf V7: Eventlocation",
    category: "event",
    language: "de",
    subject: "Blumen für Gäste und Gastgeber:innen bei {Firma}",
    body: `{Anrede}

bei Feiern in {Firma} kommen oft Blumen ins Spiel: Gäste möchten dem Brautpaar oder Geburtstagskind etwas schicken, Veranstalter:innen brauchen kurzfristig einen Strauß. Blumora liefert in alle 23 Wiener Bezirke, auch sonntags, im gewünschten Stundenfenster zwischen 9 und 22 Uhr – direkt an Ihre Adresse. Jeder Strauß wird von einer Wiener Partner-Floristik frisch gebunden.

Wenn Sie Ihren Gästen dafür einen Tipp geben möchten oder für eine Veranstaltung Blumen brauchen (auf Anfrage), sprechen wir gerne persönlich mit Ihnen.`,
    starter: true,
  },
];

const ALL_STARTERS: Starter[] = [...STARTERS, ...PR_DRAFTS];

const toTemplate = (t: Starter, now: string): OutreachTemplate => ({ ...t, attachments: t.attachments ?? [], createdAt: now, updatedAt: now });

export function starterTemplates(now: string): OutreachTemplate[] {
  return ALL_STARTERS.map((t) => toTemplate(t, now));
}

/**
 * Starter templates whose id is not in `existing` yet – for the admin action "Fehlende
 * Startvorlagen ergänzen" after new starters ship (the list is only seeded on first read).
 * Never returns or touches a template that already exists, so edits are kept; a starter the
 * admin deleted comes back only through this explicit action.
 */
export function missingStarterTemplates(existing: Pick<OutreachTemplate, "id">[], now: string): OutreachTemplate[] {
  const have = new Set(existing.map((t) => t.id));
  return ALL_STARTERS.filter((t) => !have.has(t.id)).map((t) => toTemplate(t, now));
}

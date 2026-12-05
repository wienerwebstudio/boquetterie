# On-Page-Audit Blumora (Stand 2026-12-05)

Prüfung von Titles, Meta-Descriptions, Überschriften-Struktur, Suchintention, Produkttexten,
Alt-Texten, FAQs, Aktualität, Vertrauens- und Conversion-Elementen. Grundlage: Code
(`src/app/[locale]/(shop)/**`), Inhalte (`content/*.json`) und Live-HTML von `https://blumora.at`
(Stichprobe von 26 URLs per `curl`, abgerufen 2026-12-04/05). Ergänzt
[KEYWORD-MAPPING.md](./KEYWORD-MAPPING.md) (welches Keyword → welche URL) um die Frage
**„Was genau steht auf der Seite, und was muss sich ändern?“**

**Regeln dieses Dokuments**

- Nur Fakten aus dem Repository/den Einstellungen oder aus den Angaben des Inhabers. Unbekanntes
  steht als `[…]` und ist unten als Inhaber-Frage gelistet.
- Keine Suchvolumen. Keyword-Ideen ohne Daten heißen **Hypothese**.
- Wichtig für die Umsetzung: **Produktion läuft auf Postgres.** Änderungen an `content/*.json`
  erreichen blumora.at nur über eine Content-Migration in `src/lib/content-migrations.ts`
  (Muster `transform` / `fromRepo`, eindeutige ID `2026-12-xx-seo-…`, Unit-Test in
  `tests/unit/content-migrations.test.ts`). Nur fehlende Abschnitte ergänzen bzw. nur Werte
  ersetzen, die noch dem alten Repo-Stand entsprechen – Admin-Edits nicht überschreiben.
- **Title-Länge:** Das Layout hängt an jeden Seitentitel ` | Blumora` an (10 Zeichen,
  `src/app/[locale]/layout.tsx:23`). Alle Längenangaben unten sind **gerenderte** Länge.
  Für `seo.title` heißt das: höchstens **50 Zeichen**, damit der Title ≤ 60 bleibt.
  Ausnahme: Startseite (`absoluteTitle: true`).

---

## 1. Die wichtigsten Befunde

1. **Express (1–2 Stunden) – Blumoras stärkster Vorteil – fehlt auf allen deutschen und englischen
   Themenseiten.** Er steht nur in `settings.seo.defaultDescription`, im Announcement-Bar, im
   Trust-Bar und in der FAQ `f-express`. Die Same-Day-Seiten in cs/fi/nl/da haben dagegen schon
   einen Express-Abschnitt und `f-express` in den FAQ (`content/landing-pages-cs.json:118`,
   `-fi.json:158`, `-nl.json:118`). Live geprüft: `/blumen-heute-liefern-wien` und
   `/en/same-day-flower-delivery-vienna` haben H2 „Bis wann du bestellen kannst / Order deadlines“
   und „Auch heute von Hand gebunden“ – kein Wort zu Express, keine `f-express`-FAQ.
2. **Kannibalisierung durch gleiche Title-Phrasen.** „Blumen liefern lassen in Wien“ steht im Title von
   `/` („Blumora – Blumen liefern lassen in Wien“), `/blumenversand-wien` („Blumenversand Wien – Blumen
   liefern lassen“) und `/lieferung` („Lieferung & Versand – Blumen liefern lassen in Wien“). Die
   Startseite hat dazu die H1 „Blumenversand in ganz Wien“ – also zielen drei URLs auf dasselbe.
   Englisch analog: `/en` („Flower Delivery in Vienna, Austria“) und `/en/send-flowers-vienna`
   („Send Flowers to Vienna, Austria – Flower Delivery“, H2 „How flower delivery in Vienna works“).
3. **Meta-Descriptions der Startseiten zu lang:** DE 163, EN 167 Zeichen (live) → Google kürzt genau
   den Teil „Express in 1–2 Stunden ohne Aufpreis“ weg.
4. **Themenseiten sind dünn und haben keine Vertrauens-/Conversion-Elemente:** 590–840 Wörter
   inklusive Navigation/Footer, 2–3 kurze Abschnitte, kein WhatsApp-Hinweis, keine Zahlarten, keine
   Bewertungen, kein Trust-Bar. Die Startseite hat all das (Hero-WhatsApp-Link, Trust-Bar, Reviews).
5. **Vier Themen ohne passende URL:** Blumen ins Krankenhaus (DE + EN), Blumen ins Hotel (DE),
   Blumen ins Restaurant (DE/EN), Sonntagslieferung (EN). Heute gibt es dazu nur einen Absatz auf
   `/lieferung` („Lieferung an Firmen, Hotels und Krankenhäuser“) bzw. `/en/delivery`.
6. **Zwei deutsche Themenseiten-Titles sind zu lang:** `/blumen-zum-geburtstag` 80 Zeichen,
   `/rosen-liefern` 71 Zeichen (gerendert). Über alle 25 Sprachen sind es 21 Themenseiten > 60.
7. **„Lieferung in ganz Wien“ fehlt in den Hero-Fakten der Startseite**, obwohl es stimmt: Die Bedingung
   in `src/app/[locale]/(shop)/page.tsx` verlangt, dass *alle* aktiven Zonen `region === "Wien"` sind –
   die aktive Zone „Wien Umland (NÖ)“ (`content/delivery-zones.json`, live auf `/lieferung` sichtbar)
   blendet den Fakt aus. Live geprüft: Hero zeigt nur „Sträuße ab …“.
8. **Sitemap ohne fremdsprachige Themenseiten** (siehe KEYWORD-MAPPING, live bestätigt: 2.646 `<loc>`,
   0 Treffer für `send-flowers-vienna` / `same-day-flower`). Das ist kein On-Page-Thema im engeren Sinn,
   bremst aber jede On-Page-Verbesserung der EN-Seiten.

---

## 2. Audit je Seitentyp (live, Stichprobe)

| URL | Title (Länge) | Description | H1 | Wörter* | JSON-LD | Befund |
|---|---|---|---|---|---|---|
| `/` | Blumora – Blumen liefern lassen in Wien (39) | 163 – **zu lang** | „Blumenversand in ganz Wien“ (Eyebrow als H1, visuelle Headline „Blumen, die mehr sagen.“) | 1.888 | OnlineStore | H1/Title zielen auf zwei verschiedene Phrasen; Themenseiten nicht verlinkt; Hero-Fakt „ganz Wien“ fehlt (Befund 7). Gute FAQ-Teaser (6 Fragen), Reviews, WhatsApp. |
| `/en` | Blumora – Flower Delivery in Vienna, Austria (44) | 167 – **zu lang** | „Flower delivery across Vienna“ | 1.952 | OnlineStore | Exakter Title-Match für „flower delivery vienna austria“ (Pos. 24,4). Keine Links auf EN-Themenseiten. Produktnamen teils deutsch („Zartrosa Zauber“, „Fröhlicher Blütenmix“, „Klassiker der Liebe“). |
| `/blumen` | Blumen online bestellen & liefern lassen in Wien \| Blumora (58) | 105 | „Blumen online bestellen“ | 1.454 | BreadcrumbList | Gute Intention. Intro 91 Zeichen, kein erklärender Text, keine FAQ, keine Links zu Themenseiten. 80 H3 (Produktkarten + Filter) – unkritisch. |
| `/en/flowers` | Order Flowers Online for Delivery in Vienna, Austria \| Blumora (62) | 116 | „Order flowers online“ | 1.466 | BreadcrumbList | Title 2 Zeichen zu lang. |
| `/blumen/rosen` | Rosensträuße online bestellen – Rosen für Wien \| Blumora (56) | 132 | „Rosensträuße“ | 1.006 | BreadcrumbList | H1 ohne Wien/Bestellen. Intro 90 Zeichen. Kategorie-Typ kennt keine Text-Abschnitte/FAQ. |
| `/anlaesse/geburtstag` | Blumen zum Geburtstag – Geburtstagssträuße für Wien \| Blumora (61) | 111 | „Blumen zum Geburtstag“ | 894 | BreadcrumbList | FAQ sichtbar (3 Fragen, H2 „Häufige Fragen zu …“), aber **kein FAQPage-JSON-LD** (anders als Themenseiten/`/lieferung`). Title 1 Zeichen zu lang. |
| `/anlaesse/gute-besserung` | Gute-Besserung-Blumen liefern lassen in Wien \| Blumora (54) | 94 – kurz | „Blumen zur Genesung“ | 470 | BreadcrumbList | Einzige Seite in Krankenhaus-Nähe; kein Wort zu Krankenhaus/Station. |
| `/produkt/red-passion` | Red Passion – roter Rosenstrauß \| Blumora (41) | 127 | „Red Passion“ | 542 | Product, BreadcrumbList | Solide. H2 „Alles über …“. 6 leere Alts = Größen-/Zweitbilder und Related-Hover-Bilder (dekorativ, ok). |
| `/lieferung` | Lieferung & Versand – Blumen liefern lassen in Wien \| Blumora (61) | 86 – kurz | „Lieferung & Versand“ | 1.152 | FAQPage, BreadcrumbList | Title kannibalisiert Startseite, 1 Zeichen zu lang. Inhaltlich stark (Zonen, Gebühren, 7 FAQ inkl. `f-express`, Abschnitt Firmen/Hotels/Krankenhäuser). |
| `/faq` | Häufige Fragen – Lieferung, Bestellung & Pflege \| Blumora (57) | 113 | „Häufige Fragen“ | 685 | FAQPage, BreadcrumbList | 13 Fragen. Fehlt: Sonntag, Zahlung aus dem Ausland, WhatsApp-Kontakt, Krankenhaus. Description nennt „Grußkarten“ (gibt es noch nicht). |
| `/blumenversand-wien` | Blumenversand Wien – Blumen liefern lassen \| Blumora (52) | 120 | „Blumen liefern lassen in Wien.“ | 644 | Breadcrumb, FAQPage | H1 ≠ Keyword „Blumenversand Wien“; inhaltlich Kopie von Start-/Lieferseite. |
| `/blumen-heute-liefern-wien` | Blumen heute liefern lassen in Wien \| Blumora (45) | 121 | „Blumen heute noch liefern lassen in Wien.“ | 673 | Breadcrumb, FAQPage | Kein Express, kein Sonntag im Title. |
| `/blumen-am-wochenende-liefern` | Blumen am Wochenende liefern – Wien \| Blumora (45) | 147 | „Blumen am Samstag und Sonntag liefern lassen.“ | 626 | Breadcrumb, FAQPage | Sonntag nur sekundär. |
| `/blumen-anonym-verschicken` | Blumen anonym verschicken in Wien \| Blumora (43) | 134 | „Blumen anonym verschicken.“ | 590 | Breadcrumb, FAQPage | Gut, faktisch belegt (s. Thema 5). |
| `/en/same-day-flower-delivery-vienna` | Same-Day Flower Delivery Vienna – Order by 18:30 \| Blumora (58) | 142 | „Same-day flower delivery in Vienna.“ | 729 | Breadcrumb, FAQPage | Kein Express, keine Sonntags-Erwähnung im Title. |
| `/en/send-flowers-vienna` | Send Flowers to Vienna, Austria – Flower Delivery \| Blumora (59) | 148 | „Send flowers to Vienna, Austria – hand-tied and delivered by courier.“ | 771 | Breadcrumb, FAQPage | Konkurriert mit `/en`. |
| `/en/send-flowers-from-abroad` | Send Flowers to Vienna from the UK or USA \| Blumora (51) | 147 | „Send flowers to Vienna from the UK, the USA or anywhere else.“ | 842 | Breadcrumb, FAQPage | Title verengt auf UK/USA, obwohl Kunden aus mehreren Ländern kommen. |
| `/en/flowers-for-hotel-guests-vienna` | Flowers for Hotel Guests in Vienna – Delivered \| Blumora (56) | 142 | „Flowers for hotel guests in Vienna.“ | 706 | Breadcrumb, FAQPage | Inhaltlich gut (Rezeption, Gastname, Zimmernummer). Title trifft „hotel delivery“ nur indirekt. |

\* Wörter = sichtbarer Text inkl. Header, Navigation, Footer (grobe Vergleichsgröße, kein Ziel).

### Querschnitts-Befunde

- **H-Struktur:** Überall genau eine H1, logische H2. Themenseiten: H1 = `headline`, Eyebrow = `title`.
  Ok. Einzige Schwäche: Die Startseiten-H1 ist die kleine Eyebrow-Zeile – das ist bewusst
  (`src/components/home/hero.tsx:63`) und in Ordnung, solange der Text das Ziel-Keyword trägt.
- **Alt-Texte:** Produkte vorbildlich (136 Bilder, 0 leer, 0 doppelt in `content/products.json`).
  Leere Alts live sind fast alle korrekt dekorativ (Hover-Zweitbild in Produktkarten, Anlass-/
  Kollektions-Kacheln mit Textlabel). Verbesserungswürdig: **Hero-Bild jeder Themenseite** hat
  `alt=""` (`src/app/[locale]/(shop)/[slug]/page.tsx`, `<Image src={page.image} alt="" …>`), ebenso
  die **Review-Fotos** auf der Startseite (`/media/reviews/...`, `/media/2026/12/whatsapp-image-…`).
  Dateinamen wie `whatsapp-image-2026-12-03-at-22-46-31-….jpg` sind für Bildersuche wertlos.
- **Produkttexte:** 73 aktive Produkte, Beschreibung 134–312 Zeichen (Median 211), SEO-Description
  94–165 Zeichen, alle mit „Wien“; 10 Produkt-Titles > 60 gerendert, 2 Descriptions > 155.
  Ausreichend für Produktseiten; kein dringender Handlungsbedarf. EN-Produktnamen teils deutsch –
  Markenname-Entscheidung beim Inhaber.
- **FAQs:** Gute, ehrliche Antworten (`content/faqs.json`). Es fehlen Fragen zu den Inhaber-Stärken:
  Sonntag, Krankenhaus, Zahlung mit ausländischer Karte, persönliche Hilfe per WhatsApp,
  mehrsprachiger Shop. Anlass-Seiten zeigen FAQ ohne FAQPage-JSON-LD (Rich Results für FAQ gibt
  Google seit 2023 kaum noch aus – Konsistenz, kein Ranking-Hebel; P3).
- **Aktualität:** Saisonseiten nennen korrekte Termine (Valentinstag 14.02.2027 = Sonntag,
  Muttertag 09.05.2027 = Sonntag; beide nachgerechnet). Startseiten-Saisonblock steht noch auf
  „Adventszeit“ (`content/homepage.json` → `seasonal`) – ab ~10.12. auf Weihnachten, ab ~20.01. auf
  Valentinstag umstellen (Admin, keine Code-Änderung). Liefersperren 25./26.12. und 01.01. stehen in
  `settings.blackoutDates`; die Weihnachts-/Silvesterseite verweist nur auf den Kalender – ok, aber
  ein konkreter Satz („am 25. und 26. Dezember liefern wir nicht“) hilft Last-Minute-Käufern.
- **Vertrauen & Conversion:** Startseite stark (Trust-Bar, WhatsApp, Reviews, Preise ab, PLZ-Check).
  Themenseiten haben nur PLZ-Check + Produktgrid + CTA. Es fehlen dort: WhatsApp-Hilfe
  (`settings.whatsappSupport247 = true`, Helper `whatsappSupport()` in `src/lib/social.ts`
  existiert), Zahlarten (Apple Pay, Google Pay, Karte, Klarna, eps laut `settings.payments`),
  Trust-Bar (`settings.trust`), echte Bewertungen. **Nicht** erfinden: Im Repo ist
  `content/reviews.json` leer; live zeigt die Startseite Bewertungen aus der Datenbank. Nur diese
  echten Bewertungen dürfen gezeigt werden; kein `AggregateRating` ohne echte Werte.
- **Partner-Floristen:** Repo-Texte sagen durchgehend „eine Wiener Floristik, mit der wir fest
  zusammenarbeiten“ (Singular), der Inhaber spricht von „local partner florists“ (Plural). Vor neuen
  Texten klären, welche Formulierung stimmt `[…]`.

---

## 3. Themen-Matrix (14 Suchthemen)

Legende Stärke: **stark** = eigene, passende URL mit Text, FAQ, Produkten; **mittel** = URL vorhanden,
aber Lücken (USP fehlt, unverlinkt, nicht in Sitemap); **schwach** = nur Absatz/indirekt; **keine**.

Title-Angaben sind **gerendert** (inkl. ` | Blumora`), in Klammern die Länge. Für `seo.title`
den Teil vor ` | Blumora` eintragen.

### Thema 1 – Flower delivery Vienna (EN)

- **Bestehende URLs:** `/en` (vermutlich rankend; „flower delivery vienna austria“ Ø 24,4,
  „flowers delivery vienna“ 31,6, „flower delivery vienna“ 35,1), `/en/send-flowers-vienna`,
  `/en/florist-vienna`, `/en/flowers`. DE-Gegenstück: `/`.
- **Stärke:** mittel. Exakter Title-Match, aber Description zu lang (167), USP nur im gekürzten
  Teil, keine internen Links auf EN-Themenseiten, `/en/send-flowers-vienna` konkurriert.
- **Primäre URL:** `/en`. `/en/send-flowers-vienna` bekommt die Absender-Perspektive („send to“).
- **Title (absolut):** `Flower Delivery Vienna – Same Day & Sunday | Blumora` (52)
- **Description (152):** `Flower delivery in Vienna, Austria: hand-tied bouquets to all 23 districts, 7 days a week. Same day until 18:30, express in 1–2 hours if a slot is free.`
- **H1 (Hero-Eyebrow, `homepage.hero.eyebrow` EN):** `Flower delivery in Vienna, Austria`
- **Gliederung (bestehende Startseiten-Blöcke + 1 neuer Block):**
  1. Hero (PLZ-Check, WhatsApp) – Hero-Fakt „Delivery across Vienna“ wieder sichtbar machen (Befund 7)
  2. Trust-Bar (Express 1–2 h, alle 23 Bezirke, Wunschdatum, frisch gebunden)
  3. Lieblingssträuße
  4. **Neu: „Popular in Vienna“ – Linkblock auf Themenseiten der Sprache** (EN: same-day,
     send-from-abroad, hotel guests, funeral flowers, roses, Valentine's saisonal)
  5. Anlässe, Kollektionen, So funktioniert's, Reviews, FAQ
- **FAQ (bestehende IDs, Reihenfolge):** `f-where`, `f-today`, `f-express` (neu auf Startseite),
  `f-date`, `f-anon`, `f-payment`. Neu anzulegen (siehe Abschnitt 4): `f-sunday`, `f-whatsapp`.

### Thema 2 – Same-day flower delivery Vienna (EN)

- **Bestehende URLs:** `/en/same-day-flower-delivery-vienna` (Ø 40,5). DE: `/blumen-heute-liefern-wien`.
- **Stärke:** mittel. Gute Bestellschluss-Angaben, aber kein Express, nicht in Sitemap, nur aus
  anderen Themenseiten verlinkt.
- **Title:** `Same-Day Flower Delivery Vienna – Express 1–2 h | Blumora` (57)
- **Description (141):** `Same-day flower delivery in Vienna: order by 18:30 (Sun 17:45). Express in 1–2 hours at no extra cost while slots are free. All 23 districts.`
- **H1:** `Same-day flower delivery in Vienna – express in 1–2 hours`
- **Gliederung:**
  1. Order deadlines (bestehend)
  2. **Neu: „Express delivery in 1–2 hours“** – Text aus `f-express` (EN): früheste heutige Slot im
     Checkout ist mit „Express“ markiert, kein Aufpreis, nur solange Slots frei sind.
  3. **Neu: „Same day on Sundays too“** – Bestellschluss So 17:45, Slots 9–22 Uhr.
  4. Still hand-tied, even at short notice (bestehend)
  5. **Neu (kurz): „Questions? Write to us on WhatsApp“** – nur Kanal nennen, keine Antwortzeit-Garantie
     (Ausnahme: `whatsappSupport247 = true` erlaubt „around the clock“ – Inhaber bestätigen `[…]`).
- **FAQ:** `f-today`, `f-express`, `f-sunday` (neu), `f-where`, `f-window`.

### Thema 3 – Send flowers to Vienna from abroad (EN)

- **Bestehende URLs:** `/en/send-flowers-from-abroad` (primär), `/en/send-flowers-vienna` (Absender
  allgemein). In 22 weiteren Sprachen existiert je eine „aus dem Ausland“-Seite; **DE hat keine**.
- **Stärke:** mittel (inhaltlich die beste EN-Seite: Zeitverschiebung, Zahlarten, kein Paketversand),
  aber Title auf UK/USA verengt, nicht in Sitemap, Express/Sonntag/WhatsApp/25 Sprachen fehlen.
- **Title:** `Send Flowers to Vienna from Abroad | Blumora` (44)
- **Description (150):** `Send flowers to Vienna, Austria from abroad: order in English, pay by international card or Apple Pay. Hand-tied, same day possible, help on WhatsApp.`
- **H1:** `Send flowers to Vienna from abroad – the UK, the USA or anywhere else`
- **Gliederung:**
  1. Ordering from abroad (bestehend „Ordering from the UK or the USA“, Überschrift verallgemeinern)
  2. Mind the time difference (bestehend)
  3. **Neu: „Today, on Sundays, or in 1–2 hours“** – Same Day bis 18:30 Vienna time, So 17:45, Express
  4. **Neu: „In your language, with a real person on WhatsApp“** – Shop in 25 Sprachen (Inhaber-Fakt;
     technisch prüfbar über `liveLocales()`), WhatsApp-Support
  5. From a Viennese florist, not a parcel (bestehend)
- **FAQ:** `f-payment`, `f-today`, `f-express`, `f-anon`, `f-nobody`, `f-whatsapp` (neu).
- **DE-Lücke:** `/blumen-nach-wien-schicken-aus-dem-ausland` erst anlegen, wenn Bestellungen nach
  Rechnungsland DE/CH zeigen, dass deutschsprachige Absender im Ausland relevant sind (Hypothese).

### Thema 4 – Flower delivery to hotels in Vienna (EN) / Blumen ins Hotel (DE)

- **Bestehende URLs:** `/en/flowers-for-hotel-guests-vienna`; DE **keine** (nur FAQ `f-business`,
  Abschnitt auf `/lieferung`). Checkout-Feld „Firma / Hotel“ mit Hinweis „Hilfreich bei Zustellung an
  Büro, Rezeption oder Station“ (`src/i18n/messages/de/checkout.ts:108`).
- **Stärke:** EN mittel (guter Inhalt, unverlinkt, nicht in Sitemap), DE schwach.
- **EN Title:** `Flower Delivery to Hotels in Vienna | Blumora` (45)
- **EN Description (145):** `Flowers to a hotel in Vienna: delivered to reception in all 23 districts, 7 days a week, in one-hour slots from 9:00 to 22:00. Same day possible.`
- **EN H1:** `Flower delivery to hotels in Vienna`
- **EN Gliederung:** How delivery to a hotel works (bestehend) · Timing and choice (bestehend) ·
  **Neu: „Same day and express for guests who just arrived“** · **Neu: „Restaurants, too“** (Thema 14).
- **EN FAQ:** `f-business`, `f-today`, `f-window`, `f-anon`, `f-nobody`.
- **DE neu:** siehe Thema 14 (eine gemeinsame Seite Hotel + Restaurant, keine zwei dünnen Seiten).

### Thema 5 – Anonymous flower delivery

- **Repo-Beleg, dass es möglich ist:** FAQ `f-anon` („Ohne Grußkarte steht dein Name nirgends am
  Strauß, und die Rechnung geht nur an dich“); Themenseite `/blumen-anonym-verschicken`; Checkout hat
  eine Anonym-Option im Grußkarten-Schritt (`src/components/checkout/step-greeting.tsx:61`, aktiv sobald
  Grußkarten eingeschaltet werden – derzeit `greetingCard.enabled = false`); die Kurier-Buchung
  übermittelt als Absender die Abholstelle, nicht den Kunden (`src/lib/courier/riderx-core.ts:199`,
  Notiz nur „Blumora {Bestellnr}: {Artikel}“). → **Anonym ist belegt**, in genau dieser Formulierung
  („kein Absender am Strauß, Rechnung und E-Mails nur an dich“).
- **Inhaber-Fragen:** Sieht oder hört die empfangende Person beim Kurier (SMS/Anruf durch RiderX) etwas
  über den Besteller `[…]`? Rufen Kurier/Partner bei Nicht-Zustellung den Besteller oder die
  Empfängerin an, und was wird dabei gesagt `[…]`?
- **Bestehende URLs:** DE `/blumen-anonym-verschicken` (stark für die Nische). EN **keine** (nur Abschnitt
  „A secret admirer?“ auf der Valentinsseite, FAQ `f-anon`).
- **DE Title:** `Blumen anonym verschicken in Wien | Blumora` (43) – bleibt.
- **DE Description (149):** `Blumen anonym verschicken in Wien: kein Absender am Strauß, Rechnung und E-Mails nur an dich. Von Hand gebunden, per Kurier geliefert, auch sonntags.`
- **EN (P3, erst bei Nachfrage-Signal aus Ads-Suchbegriffen – Hypothese):** `/en/send-flowers-anonymously-vienna`
  - Title: `Send Flowers Anonymously in Vienna | Blumora` (44)
  - Description (150): `Send flowers anonymously in Vienna: no sender name on the bouquet, invoice and e-mails go only to you. Hand-tied, delivered by courier, 7 days a week.`
  - H1: `Send flowers anonymously in Vienna`
  - Gliederung: How your name stays private · Think it over first · What we need for delivery
    (Übersetzung der DE-Abschnitte) · FAQ `f-anon`, `f-card`, `f-nobody`.

### Thema 6 – Sunday flower delivery Vienna (EN) / Blumen am Sonntag (DE)

- **Belege:** alle drei Wien-Zonen `deliveryDays [0..6]`, `sameDayCutoffSunday: "17:45"`,
  Slots 9–22 Uhr (`content/delivery-zones.json`); Inhaber: Sonntagslieferung. NÖ-Umland nur Di/Do/Sa.
- **Bestehende URLs:** DE `/blumen-am-wochenende-liefern` (mittel, Sonntag nur sekundär).
  EN **keine** (Erwähnungen in Same-Day-, Florist- und Muttertagsseite).
- **DE Title:** `Blumen am Sonntag liefern lassen in Wien | Blumora` (50) – Slug bleibt.
- **DE Description (145):** `Blumen am Sonntag in Wien liefern lassen: Zeitfenster von 9 bis 22 Uhr, am selben Tag bei Bestellung bis 17:45 Uhr, solange ein Fenster frei ist.`
- **DE H1:** `Blumen am Sonntag und Samstag liefern lassen – in ganz Wien`
- **DE Gliederung:** Sonntag: bis 17:45 bestellen, heute noch liefern · Samstag (bestehend) · Express
  auch am Wochenende · Feste, die auf einen Sonntag fallen (bestehend) · Feiertage: Kalender zeigt
  gesperrte Tage (25./26.12., 01.01. laut `blackoutDates`).
- **DE FAQ:** `f-sunday` (neu), `f-today`, `f-express`, `f-window`.
- **EN (P2):** zunächst Abschnitt in `/en/same-day-flower-delivery-vienna` (Thema 2). Eigene Seite
  `/en/sunday-flower-delivery-vienna` erst bei Nachfrage-Signal (Hypothese; ein Wettbewerber hat eine,
  siehe WETTBEWERB.md):
  - Title: `Sunday Flower Delivery in Vienna | Blumora` (42)
  - Description (129): `Sunday flower delivery in Vienna: one-hour slots from 9:00 to 22:00, same day if you order by 17:45. Hand-tied, all 23 districts.`
  - H1: `Sunday flower delivery in Vienna`

### Thema 7 – Blumenversand Wien (DE)

- **Bestehende URLs:** `/` (H1 „Blumenversand in ganz Wien“), `/blumenversand-wien` (Title
  „Blumenversand Wien – Blumen liefern lassen“), `/lieferung`. Ø Position 66,3 – rankende URL unbekannt.
- **Stärke:** mittel, aber dreifach kannibalisiert.
- **Entscheidung (konsistent mit KEYWORD-MAPPING, vorbehaltlich Search-Console-Daten „Seite × Anfrage“):**
  `/blumenversand-wien` = primär für „Blumenversand Wien“ (Ablauf, Kosten, Lieferzeit) und von der
  Startseite mit genau diesem Anker verlinkt; `/` = „Blumen bestellen / liefern lassen Wien“;
  `/lieferung` = Service-Seite (Kosten, Zonen, Zeitfenster) ohne „Blumen liefern lassen“ im Title.
  Zeigt Search Console, dass `/` die Impressionen für „blumenversand wien“ bekommt, Rollen tauschen
  (dann `/blumenversand-wien` auf „Blumen in Wien verschicken – Anleitung“ umstellen).
- **`/blumenversand-wien` Title:** `Blumenversand Wien: Ablauf, Kosten, Lieferzeit | Blumora` (56)
- **Description (154):** `Blumenversand in Wien: so läuft es ab, was die Lieferung kostet (gratis, 4,90 € oder 7,90 €) und bis wann du bestellst. Alle 23 Bezirke, 7 Tage die Woche.`
- **H1:** `Blumenversand in Wien – so kommen deine Blumen an`
- **Gliederung:** So geht's (bestehend) · **Neu: „Bis wann bestellen: Same Day, Express, Sonntag“** ·
  Lieferkosten nach Bezirk (aus Abschnitt 1 herauslösen) · Von Hand gebunden, direkt geliefert
  (bestehend) · **Neu: „Firmen, Hotels, Krankenhäuser“** (1 Absatz, Links auf Themen 13/14) ·
  **Neu: „Hilfe per WhatsApp“**.
- **FAQ:** `f-where`, `f-today`, `f-express`, `f-window`, `f-nobody`, `f-payment`.
- **Startseite `/`:**
  - Title (absolut): `Blumen bestellen & liefern lassen in Wien | Blumora` (51)
  - Description (152): `Blumen online bestellen und in ganz Wien liefern lassen: alle 23 Bezirke, auch sonntags. Same Day bis 18:30, Express in 1–2 Std., wenn ein Fenster frei.`
  - H1 (Hero-Eyebrow): `Blumen liefern lassen in ganz Wien`
- **`/lieferung`:**
  - Title: `Lieferkosten & Lieferzeiten in Wien | Blumora` (45)
  - Description (149): `Lieferung in alle 23 Wiener Bezirke: gratis, 4,90 € oder 7,90 € je Bezirk, stündliche Zeitfenster 9–22 Uhr, 7 Tage die Woche, Same Day bis 18:30 Uhr.`
  - H1: `Lieferung in Wien: Kosten, Tage und Zeitfenster`

### Thema 8 – Blumen heute liefern Wien (DE)

- **Bestehende URLs:** `/blumen-heute-liefern-wien` (primär), `/blumen-am-abend-liefern` (Ergänzung).
- **Stärke:** mittel – Express fehlt (Befund 1), Sonntag nur im Text.
- **Title:** `Blumen heute liefern Wien – Express 1–2 Std. | Blumora` (54)
- **Description (154):** `Blumen heute noch in Wien liefern lassen: Mo–Sa bis 18:30, So bis 17:45 bestellen. Express in 1–2 Stunden ohne Aufpreis, solange ein Zeitfenster frei ist.`
- **H1:** `Blumen heute noch liefern lassen in Wien – auch als Express`
- **Gliederung:** Bis wann du bestellen kannst (bestehend) · **Neu: „Express in 1–2 Stunden“** (Text aus
  `f-express`) · **Neu: „Auch am Sonntag“** · Auch heute von Hand gebunden (bestehend) ·
  **Neu: „Schnell nachfragen per WhatsApp“**.
- **FAQ:** `f-today`, `f-express`, `f-sunday` (neu), `f-where`, `f-window`.
- **Hinweis Formulierung Express:** Die Engine verlangt für Same-Day-Fenster, dass das Fenster
  mindestens 120 Minuten nach Bestellung endet (`SAME_DAY_MIN_MINUTES`, `src/lib/delivery.ts:53`); der
  Kurier holt zum Fensterbeginn ab. Bei einer Bestellung um 14:01 ist das früheste Fenster 16–17 Uhr.
  „1–2 Stunden“ ist also nicht immer exakt. Formulierung deshalb wie in `f-express` mit Bedingung
  („solange ein Zeitfenster frei ist“) und zusätzlich „je nach Verfügbarkeit“ (Inhaber-Wortlaut).
  Inhaber bestätigen lassen `[…]`.

### Thema 9 – Rosen bestellen Wien (DE)

- **Bestehende URLs:** `/blumen/rosen` (Kategorie, H1 „Rosensträuße“), `/rosen-liefern` (Ratgeber,
  Title 71 Zeichen – zu lang). EN: `/en/flowers/rosen`, `/en/roses-delivery-vienna`.
- **Stärke:** mittel (gutes Sortiment: viele Rosensträuße in 6 Größen von 9 bis 99 Rosen), aber
  Kannibalisierungs-Paar und dünner Kategorie-Text (Intro 90 Zeichen).
- **Primäre URL „Rosen bestellen Wien“:** `/blumen/rosen` (transaktional, ganze Auswahl).
- **`/blumen/rosen` Title:** `Rosen bestellen Wien – Rosensträuße liefern | Blumora` (53)
- **Description (155):** `Rosen in Wien bestellen: rote, rosa und weiße Rosensträuße, viele in sechs Größen von 9 bis 99 Rosen. Von Hand gebunden, auch heute und sonntags geliefert.`
- **H1 (`headline`):** `Rosen bestellen in Wien`
- **Kategorie-Gliederung (braucht Code, s. Abschnitt 5):** Produktgrid · kurzer Text unter dem Grid
  „Größen von 9 bis 99 Rosen“ · „Rot, Rosa, Weiß, Blau, Schwarz“ · „Heute, sonntags, als Express“ ·
  Link „Ratgeber: Rosen liefern lassen“ → `/rosen-liefern`.
- **FAQ (Kategorie):** `f-today`, `f-express`, `f-photo`, `f-anon`.
- **`/rosen-liefern` (Ratgeber):**
  - Title: `Rosen liefern lassen in Wien – so geht's | Blumora` (50)
  - Description (151): `Rosen in Wien liefern lassen: Farben, Größen von 9 bis 99 Rosen, Zeitfenster von 9 bis 22 Uhr und Lieferkosten nach Bezirk – mit Auswahl zum Bestellen.`
  - H1 bleibt „Rosen liefern lassen in Wien – so läuft es ab.“

### Thema 10 – Geburtstagsblumen Wien (DE)

- **Bestehende URLs:** `/anlaesse/geburtstag` (50 Produkte, FAQ, in 25 Sprachen mit hreflang),
  `/blumen-zum-geburtstag` (Ratgeber, Title 80 Zeichen). EN: `/en/occasions/geburtstag`.
- **Stärke:** mittel – zwei URLs, eine davon mit viel zu langem Title.
- **Primäre URL:** `/anlaesse/geburtstag`.
  - Title: `Geburtstagsblumen Wien – Sträuße bestellen | Blumora` (52)
  - Description (146): `Geburtstagsblumen in Wien bestellen: bunte, fröhliche und elegante Sträuße, von Hand gebunden. Lieferung am Geburtstag selbst, auch am Wochenende.`
  - H1 (`headline`): `Blumen zum Geburtstag – geliefert in Wien`
  - FAQ: `f-date`, `f-window`, `f-today`, `f-nobody` (statt `f-card`, das nur „gibt es noch nicht“ sagt).
- **`/blumen-zum-geburtstag` (Ratgeber, verlinkt auf die Anlass-Seite):**
  - Title: `Geburtstagsblumen verschicken: Ablauf & Kosten | Blumora` (56)
  - Description (144): `So kommen Blumen pünktlich zum Geburtstag in Wien an: Datum und Zeitfenster wählen, Lieferkosten nach Bezirk, was passiert, wenn niemand da ist.`
  - Gliederung: Lieferung am Geburtstag (bestehend) · **Neu: „Heute vergessen? Same Day und Express“** ·
    Lieferkosten (bestehend) · Wenn niemand zu Hause ist (bestehend) · Link „Alle Geburtstagssträuße“.

### Thema 11 – Valentinstag Blumen Wien (DE + EN)

- **Bestehende URLs:** `/valentinstag-blumen-wien`, `/en/valentines-day-flowers-vienna`. Stark im Inhalt
  (Farben, Größen, früh bestellen, anonym), DE nennt „2027 Sonntag“, EN nicht.
- **Frist:** bis Mitte Jänner indexiert, Startseiten-Saisonblock ab ~20.01.
- **DE Title:** `Valentinstag Blumen Wien – Lieferung am 14.2. | Blumora` (55)
- **DE Description (153):** `Valentinstag 2027 ist ein Sonntag – wir liefern in Wien auch sonntags. Rosen und Sträuße, von Hand gebunden, im Zeitfenster deiner Wahl von 9 bis 22 Uhr.`
- **DE H1:** `Blumen zum Valentinstag in Wien – auch am Sonntag, 14. Februar`
- **EN Title:** `Valentine's Day Flowers Vienna – 14 Feb Delivery | Blumora` (58)
- **EN Description (154):** `Valentine's Day 2027 is a Sunday – we deliver in Vienna on Sundays too. Red roses and romantic bouquets, hand-tied, in a one-hour slot from 9:00 to 22:00.`
- **Gliederung (beide):** Rot, Rosa oder ganz anders (bestehend) · Früh bestellen, Zeitfenster wählen
  (bestehend, EN um „Sunday 14 February 2027“ ergänzen) · **Neu: „Am 14. noch vergessen? Same Day bis
  17:45 (Sonntag)“** · Überraschung ohne Namen (bestehend).
- **FAQ:** `f-window`, `f-date`, `f-sunday` (neu), `f-today`, `f-anon`.

### Thema 12 – Muttertag Blumen Wien (DE + EN)

- **Bestehende URLs:** `/muttertag-blumen-wien`, `/en/mothers-day-flowers-vienna`. Stark für die
  Saison (Datum 09.05.2027, Sonntagslieferung, Erinnerungsfunktion). Priorität P3 bis März.
- **DE Title:** `Muttertag Blumen Wien – Lieferung am Sonntag | Blumora` (54)
- **DE Description (148):** `Muttertag ist am 9. Mai 2027, einem Sonntag – wir liefern in Wien auch sonntags. Sträuße in sanften Farben, von Hand gebunden, Zeitfenster 9–22 Uhr.`
- **DE H1:** `Muttertag in Wien: Blumen, die auch am Sonntag ankommen`
- **Gliederung:** Der Termin (bestehend) · Welche Blumen für Mama (bestehend) · **Neu: „Aus dem Ausland
  an Mama in Wien“** (Zeitverschiebung, Sprache, Zahlung – Link Thema 3).
- **FAQ:** `f-date`, `f-window`, `f-sunday` (neu), `f-nobody`.

### Thema 13 – Blumen ins Krankenhaus liefern (DE) / hospital flower delivery (EN)

- **Belege im Repo:** `/lieferung`-Abschnitt „Lieferung an Firmen, Hotels und Krankenhäuser“ („Gib im
  Checkout Firmen- oder Hotelnamen sowie Abteilung, Station oder Zimmernummer an. Wir liefern an
  Rezeption oder Empfang. Bitte beachte, dass manche Einrichtungen keine Blumen auf Stationen
  erlauben.“), Checkout-Hinweis „… Rezeption oder Station“, `/tag-der-pflege-blumen` („Ob Blumen auf
  einer Station … erlaubt sind, ist sehr unterschiedlich“). Inhaber: Lieferungen an Krankenhäuser.
- **Bestehende URLs:** keine eigene. Indirekt `/anlaesse/gute-besserung` (kein Wort zu Krankenhaus),
  `/lieferung`; EN `/en/occasions/gute-besserung`, `/en/delivery`.
- **Stärke:** schwach.
- **Neu DE:** `/blumen-ins-krankenhaus-liefern-wien` (eine Seite, **keine** Seiten je Spital)
  - Title: `Blumen ins Krankenhaus liefern – Wien | Blumora` (47)
  - Description (150): `Blumen ins Krankenhaus in Wien liefern lassen: was du für die Zustellung brauchst, was Stationen erlauben und welche Sträuße passen. 7 Tage die Woche.`
  - H1: `Blumen ins Krankenhaus liefern lassen – in ganz Wien`
  - Gliederung:
    1. Was wir für die Zustellung brauchen – voller Name der Patientin/des Patienten, Name und Adresse
       des Krankenhauses, Station/Zimmer im Feld „Firma / Hotel“ bzw. Zusatz, Hinweis für den Kurier.
    2. Wo der Strauß abgegeben wird – an Empfang/Pforte bzw. Rezeption (Repo-Fakt); ob auch auf die
       Station `[…]`.
    3. Vorher nachfragen – manche Einrichtungen erlauben keine Blumen auf Stationen (Repo-Fakt);
       keine eigenen Hygieneregeln erfinden, nur „frag auf der Station nach“.
    4. Welche Sträuße passen – sanfte Farben aus `/anlaesse/gute-besserung` (Link), kleine Größen;
       Pflanzen im Topf nur mit Hinweis, vorher zu fragen (keine Aussage, ob erlaubt).
    5. Zeit – Zeitfenster 9–22 Uhr; Besuchs-/Annahmezeiten des Hauses beachten `[…]`; Same Day/Express.
  - FAQ (neu anzulegen, `category: "lieferung"`): „Kann ich Blumen ins Krankenhaus liefern lassen?“ ·
    „Was muss ich als Adresse angeben?“ · „Was passiert, wenn die Patientin schon entlassen ist?“
    (Antwort nur mit Inhaber-Fakt `[…]`) · dazu `f-today`, `f-express`.
- **Neu EN:** `/en/flowers-to-hospital-vienna`
  - Title: `Flower Delivery to Hospitals in Vienna | Blumora` (48)
  - Description (142): `Sending flowers to a hospital in Vienna: what to enter at checkout, what wards may not allow and which bouquets suit. Delivered 7 days a week.`
  - H1: `Flower delivery to hospitals in Vienna`
  - Gliederung/FAQ wie DE.
- **Inhaber-Fragen (vor Veröffentlichung):** Übergabe nur an Pforte/Empfang oder auch auf Station `[…]`?
  Was passiert bei Entlassung/Verlegung `[…]`? Gibt es Häuser, die gar keine Blumen annehmen `[…]`?

### Thema 14 – Blumen ins Restaurant liefern (DE)

- **Belege:** Inhaber: Lieferungen an Restaurants. Repo: nur Nebensatz in `landing-pages-ro.json`
  („restaurant ori la un hotel … notează la comandă numele localului“), `subscription.json` (Abo,
  deaktiviert), `/blumen-zur-eroeffnung`. Checkout: Feld „Firma / Hotel“, Zustellhinweis, Zeitfenster.
- **Bestehende URLs:** keine. **Stärke:** keine.
- **Empfehlung:** keine eigene dünne Restaurant-Seite, sondern **eine** DE-Seite Hotel + Restaurant
  (Thema 4 DE) mit eigenem H2 für Restaurants. Suchnachfrage für „blumen ins restaurant liefern“
  ist **Hypothese**.
- **Neu DE:** `/blumen-ins-hotel-liefern-wien`
  - Title: `Blumen ins Hotel oder Restaurant liefern – Wien | Blumora` (57)
  - Description (140): `Blumen ins Hotel oder Restaurant in Wien liefern: Übergabe an Rezeption oder Personal, Zeitfenster 9–22 Uhr, alle 23 Bezirke, auch sonntags.`
  - H1: `Blumen ins Hotel oder Restaurant liefern – in Wien`
  - Gliederung:
    1. Ins Hotel: Hotelname, Gastname wie in der Buchung, Zimmernummer falls bekannt; Übergabe an der
       Rezeption (Repo-Fakt, `f-business`); Datum am/nach Anreisetag (aus EN-Hotelseite).
    2. Ins Restaurant: Name des Lokals, Name der Reservierung im Zustellhinweis, Zeitfenster vor der
       Reservierung; Übergabe an das Personal `[…]` (Ablauf vom Inhaber bestätigen lassen).
    3. Timing: Zeitfenster 9–22 Uhr, Same Day, Express, Sonntag.
    4. Anonym oder mit Namen (Link Thema 5).
  - FAQ: `f-business`, `f-window`, `f-today`, `f-anon`, neu „Kann ich Blumen an einen Tisch im Restaurant
    liefern lassen?“ (Antwort nur mit Inhaber-Fakt `[…]`).
- **EN:** Restaurant-Abschnitt in `/en/flowers-for-hotel-guests-vienna` ergänzen (Thema 4).

---

## 4. Neue FAQ-Einträge (nur belegte Fakten)

In `content/faqs.json` + Übersetzungen in `content/i18n-{locale}.json` (`faqs`) + Content-Migration.

| ID | Frage (DE) | Antwort (DE) – Quellen |
|---|---|---|
| `f-sunday` | Liefert ihr auch am Sonntag? | Ja. In ganz Wien liefern wir auch sonntags, in stündlichen Zeitfenstern zwischen 9 und 22 Uhr. Bestellst du sonntags bis 17:45 Uhr, kann der Strauß noch am selben Tag kommen, solange ein Zeitfenster frei ist. *(delivery-zones: deliveryDays 0–6, sameDayCutoffSunday 17:45)* |
| `f-whatsapp` | Kann ich euch persönlich erreichen? | Ja – schreib uns auf WhatsApp oder per E-Mail an office@blumora.at. *(settings.brand.social.whatsapp, brand.email; „rund um die Uhr“ nur, wenn `whatsappSupport247` vom Inhaber bestätigt `[…]`)* |
| `f-abroad` | Kann ich aus dem Ausland bestellen? | Ja. Den Shop gibt es in mehreren Sprachen, alle Zeiten sind Wiener Zeit, bezahlt wird u. a. mit Karte, Apple Pay oder Google Pay – auch mit ausländischen Karten. *(settings.payments, EN-Seite „send-flowers-from-abroad“; Anzahl Sprachen aus `liveLocales()` statt fest)* |
| `f-hospital` | Kann ich Blumen ins Krankenhaus liefern lassen? | Ja. Gib Name des Krankenhauses, Station und Zimmer an. Wir liefern an Empfang bzw. Rezeption. Manche Einrichtungen erlauben keine Blumen auf Stationen – frag am besten vorher nach. *(pages.json „lieferung“)* |

`f-payment` sollte zusätzlich die Zahlarten nennen (Apple Pay, Google Pay, Kreditkarte, Klarna, eps –
aus `settings.payments`, nur `enabled: true`), statt nur „siehst du im letzten Schritt“.
`/faq`-Description: „Grußkarten“ streichen (gibt es noch nicht), stattdessen „Express, Sonntag“.
Vorschlag `/faq` Title: `Häufige Fragen zu Blumenlieferung in Wien | Blumora` (51); Description (144):
`Antworten zu Lieferung in Wien: Same Day bis 18:30, Express in 1–2 Stunden, Sonntagslieferung, Zeitfenster, anonym schenken, Zahlung und Pflege.`

`/blumen` Description (151): `Blumen online bestellen und in Wien liefern lassen: über 70 von Hand gebundene Sträuße, Pflanzen und Kränze ab 36,90 €. Mit Wunschdatum, auch sonntags.`
(Anzahl und „ab“-Preis vor Veröffentlichung gegen Live-Katalog prüfen; besser dynamisch.)
`/en/flowers` Title kürzen: `Order Flowers Online – Delivery in Vienna | Blumora` (51).

---

## 5. Umsetzungsplan (Repo)

Reihenfolge nach Wirkung/Aufwand. Kein Eingriff in Checkout, Zahlung, Bestellung oder Kurier.

1. **Content-Migration `2026-12-05-seo-express-sunday-sections`** (P0): fügt in DE
   `blumen-heute-liefern-wien`, `blumen-am-wochenende-liefern`, `blumenversand-wien` und EN
   `same-day-flower-delivery-vienna`, `send-flowers-from-abroad`, `send-flowers-vienna` je einen
   Express-/Sonntags-Abschnitt ein (nur wenn kein Abschnitt mit „Express“ existiert) und ergänzt
   `f-express` in `faqIds`. Muster: `appendMissingBySlug`/`mapList` in `src/lib/content-migrations.ts`.
   Test: Migration ist idempotent, überschreibt geänderte Admin-Texte nicht.
2. **Content-Migration `2026-12-05-seo-titles-descriptions`** (P0/P1): neue `seo.title`/`seo.description`
   aus Abschnitt 3 – je Feld nur ersetzen, wenn der gespeicherte Wert noch dem alten Repo-Wert
   entspricht (`fromRepo`-Muster). Betrifft `settings.seo` (DE) und `i18n-en.settings.seo`,
   `pages.lieferung.seo`, Landingpages DE/EN, `categories.rosen`, `occasions.geburtstag`,
   `homepage.hero.eyebrow` (DE/EN). Test: alle neuen gerenderten Titles ≤ 60, Descriptions ≤ 155.
3. **Unit-Test „SEO-Längen“** (P1): über alle `content/landing-pages*.json`, Kategorien, Anlässe,
   Seiten und `settings.seo` – `seo.title.length + 10 ≤ 60` (Startseite ohne Suffix), Description
   ≤ 155. Heute 21 Themenseiten-Titles zu lang → zuerst als Warnliste, nach Migration als harte Regel.
4. **Startseite: Linkblock auf Themenseiten je Sprache** (P1, Code): kleiner Server-Block unter den
   Kollektionen, Daten aus `getLandingPages(locale)` + kuratierte Slug-Liste in `src/lib/landing-links.ts`.
   Überschrift über vorhandenen Key (`m.content.landing.relatedTitle`) oder neuer Key in **allen 25**
   `src/i18n/messages/*/`.
5. **Trust-/Conversion-Leiste auf Themenseiten** (P1, Code): in `src/app/[locale]/(shop)/[slug]/page.tsx`
   die vorhandene `TrustBar` (`settings.trust`) unter dem Hero und den WhatsApp-Link aus
   `whatsappSupport(settings)` (wie im Hero der Startseite) einbauen; vorhandene Message-Keys
   `m.layout.social.whatsappSupport(247)` nutzen. Keine erfundenen Bewertungen.
6. **Hero-Fakt „Lieferung in ganz Wien“** (P2, Code): Bedingung in
   `src/app/[locale]/(shop)/page.tsx` von „alle aktiven Zonen sind Wien“ auf „aktive Wien-Zonen decken
   1010–1230 ab“ umstellen. Test mit NÖ-Zone aktiv.
7. **Neue Themenseiten** (P1): DE `blumen-ins-krankenhaus-liefern-wien`, DE `blumen-ins-hotel-liefern-wien`,
   EN `flowers-to-hospital-vienna` per Migration `2026-12-05-seo-new-topic-pages`
   (`appendMissingBySlug`), in `LANDING_GROUPS` eintragen; **erst nach Antwort auf die Inhaber-Fragen**.
8. **Kategorie-Text unter dem Grid** (P2, Code + Typ): optionales `sections`/`faqIds` für `Category`
   (`src/types/index.ts`), Rendering in `blumen/[category]/page.tsx`, zuerst für `rosen`, `trauer`.
9. **Alt-Texte** (P3): optionales `imageAlt` für Landingpages (Typ, Admin-Formular, Rendering statt
   `alt=""`); Review-Fotos mit Alt aus Produktname („Kundenfoto: {Produkt}“) – nur wenn das Foto
   wirklich das Produkt zeigt.
10. **FAQPage-JSON-LD auf Anlass-Seiten** (P3, Konsistenz). *Nachtrag Schema (2026-12-05): FAQ-Rich-Results
    zeigt Google seit 2026-05-07 nicht mehr (Feature eingestellt). Das vorhandene Markup bleibt, weil es dem
    sichtbaren Inhalt entspricht, bringt aber keinen Rich-Result-Nutzen – keine weiteren FAQPage-Ausbauten
    (siehe `docs/seo/STRUCTURED-DATA-MERCHANT.md`).*

Alle neuen Texte zuerst DE + EN; weitere Sprachen nur, wenn die Übersetzung geprüft werden kann.

### Umsetzungsstand (2026-12-05)

- **1, 2, 3 umgesetzt** als eine Migration `2026-12-05-seo-onpage` (`src/lib/content-updates-onpage.ts`,
  Test `tests/unit/seo-onpage.test.ts`). Abweichungen: Startseiten-Title/-Description kamen schon aus
  `2026-12-05-seo-home-titles` (International); `categories.rosen` unverändert (56 Zeichen, bereits
  transaktional); Längen-Test DE/EN hart mit Title ≤ 60 und Description ≤ 160 (Startseite ausgenommen:
  EN 62 Zeichen, bewusst mit „Austria“); Fremdsprachen nicht geprüft (muttersprachlich gegenlesen).
- **4, 7** von den Bereichen Technik/Programmatik umgesetzt (`TopicLinks`, Migration
  `2026-12-05-seo-landing-wave2`; EN-Krankenhausseite heißt `/en/hospital-flower-delivery-vienna`).
- **5, 6, 10 umgesetzt** (Code): Trust-Leiste + WhatsApp-Zeile auf allen Themenseiten (vorhandene Keys),
  `coversAllOfVienna()` in `src/lib/delivery.ts`, FAQPage-JSON-LD auf Anlass-Seiten; dort `f-card`
  durch `f-today` ersetzt.
- **Offen:** 8 (Kategorie-Text), 9 (Alt-Texte), neue FAQs aus Abschnitt 4 (bräuchten geprüfte
  Übersetzungen in 24 Sprachen, weil `/faq` alle Fragen in jeder Sprache zeigt), EN-Restaurant-Abschnitt
  (Übergabe ungeklärt, Abschnitt 6).

---

## 6. Offene Inhaber-Fragen und externe Aktionen

- Express: Ist „in 1–2 Stunden, je nach Verfügbarkeit“ die gewünschte Formulierung, obwohl das früheste
  Same-Day-Fenster technisch bis knapp 3 Stunden nach Bestellung enden kann? `[…]`
- Anonym: Erfährt die empfangende Person über Kurier-SMS/-Anruf oder bei Nicht-Zustellung etwas über
  den Besteller? `[…]`
- Krankenhaus: Übergabe Pforte/Empfang oder Station? Ablauf bei Entlassung/Verlegung? `[…]`
- Restaurant: Übergabe an Personal, Abstimmung mit Reservierung? `[…]`
- Partner-Floristik(en): Singular oder Plural in allen Texten? `[…]`
- WhatsApp „rund um die Uhr“ (`whatsappSupport247: true`) wirklich zugesagt? `[…]`
- EN-Produktnamen (z. B. „Zartrosa Zauber“) bewusst deutsch lassen? `[…]`
- Search Console: Leistungsbericht **Seite × Suchanfrage** exportieren, um für „blumenversand wien“,
  „flower delivery vienna“ und „blumenabo wien“ die rankende URL zu bestimmen (Entscheidung Thema 7).
- Google Ads: Suchbegriff-Bericht wöchentlich – Nachfrage-Signal für die als Hypothese markierten
  Seiten (EN anonym, EN Sonntag, Restaurant, DE „aus dem Ausland“).
- Saisonblock der Startseite im Admin umstellen: Weihnachten ab ~10.12., Valentinstag ab ~20.01.

# Improvement Log – Blumora (bloomery.at)

Fortlaufendes Arbeitsprotokoll des autonomen Verbesserungszyklus (Research → Audit → Design → Implement → Test → Measure → Review → Improve). Wer hier weiterarbeitet: zuerst Abschnitt 9 lesen.

Hinweise zur Lage:
- Marke ist **Blumora**, die Domain ist vorerst noch `bloomery.at` (`blumora.at` zeigt per DNS bereits auf Netlify, ist dort aber noch nicht als Domain hinterlegt – siehe 2.5 und Abschnitt 8). Dateiname wie beauftragt.
- Branch `claude/boquetterie-flower-shop-mooodl`; **jeder Push dorthin deployt bei Netlify live.** Deshalb nur geprüfte Stände pushen.
- Bestellen ist bewusst gesperrt (`NEXT_PUBLIC_ORDERS_PAUSED=true` bei Netlify), bis Zahlung, Datenbank und Mail eingerichtet sind.

## 1. Aktueller Projektzustand

- Next.js 16 (App Router), TypeScript, Tailwind v4, Zustand. Inhalte in `content/*.json`, Laufzeitdaten in `data/` bzw. Postgres. Architektur siehe `CLAUDE.md`.
- Sortiment: 53 Produkte des Partnerfloristen mit Preisen aus der Kalkulation, Lieferung 0 / 3,99 / 7,99 € je Bezirk, Zeitfenster 9–12 / 12–17 / 17–22.
- RiderX-Kurieranbindung fertig, aber nicht aktiviert (Zugangsdaten fehlen bei Netlify).
- Öffentlich erreichbar, Kasse gesperrt.

## 2. Audit-Ergebnisse

### 2.1 CI (2026-11-15)
- 5 von 14 CI-Läufen rot. Ursache A: `next/font/google` lädt beim Build von Google und scheitert sporadisch (`module-not-found` in der Manrope-CSS). Ursache B: a11y-Scan `/anlaesse/geburtstag` lief in das 90-s-Navigations-Timeout, weil `page.goto` auf `load` wartet und die Bildoptimierung auf dem 2-Kern-Runner bei kaltem Cache sehr langsam ist. Kein echter axe-Verstoß.

### 2.2 Inhalte / Wahrheitsgehalt (2026-11-15)
- Beispiel-Bewertungen mit Namen und „Verifizierter Kauf“-Optik in `content/reviews.json` (als `demo` markiert, aber öffentlich).
- Texte behaupteten eigenes Studio, eigene Florist:innen, eigene Zusteller, „stehend in Wasser“, „erst am Liefertag“, Verpackung „Seidenpapier, Leinenband, keine Folie“, Premium-Karte aus Baumwollpapier. Nichts davon ist belegt.
- Blumen-Abo mit erfundenen Plänen, Preisen, Stielzahlen und Rabatten öffentlich.
- Öffentlich sichtbarer Platzhalter-Block „Unsere Geschichte“ auf „Über uns“.

### 2.3 Code-Audit SEO / Sicherheit / A11y / Performance (2026-11-15, 33 Funde)
Die wichtigsten:
- **Wahrheit:** Studio-/Zusteller-/Verpackungsaussagen auch auf jeder Produktseite (`details.tsx`), in Landingpages, Kategorien, Anlässen, Mails, Firmenkunden. Same-Day wurde beworben, obwohl kein Produkt `sameDayCapable` ist (Seite `/blumen-heute-liefern` zeigte 0 Produkte). Erfundene Öffnungszeiten, Gutschein `WILLKOMMEN10` aktiv, Zahlungslogos trotz Mock-Zahlung.
- **Recht:** Impressum/AGB/Datenschutz/Widerruf nur Platzhalter, aber indexierbar und in der Sitemap; interne Platzhalter-Notizen öffentlich lesbar; Kontaktseite zeigte „[Telefonnummer – bitte ergänzen]“; Newsletter (Single-Opt-in) sammelte Daten ohne Datenschutzerklärung.
- **SEO:** Root-Layout setzte `canonical: "/"` für alle Seiten ohne eigenen Canonical; alle 53 Produkttitel endeten doppelt auf „| Blumora | Blumora“; `/blumen/<unbekannt>` und `/anlaesse/<unbekannt>` lieferten 200 statt 404; leere Kategorien (Bestseller, Neu) indexierbar und verlinkt; Sitemap mit `lastModified = jetzt` auf jeder URL; og:title überall der der Startseite; JSON-LD `Florist` (impliziert Ladengeschäft) und `InStock` trotz Bestellsperre.
- **Sicherheit:** Admin-Login ohne Rate-Limit; Limiter vertraut dem linken `X-Forwarded-For`; Bestell-Lookup unterscheidet 403/404; Kontakt- und Abo-Route schreiben am Store vorbei ins Dateisystem; kein CSP.
- **A11y:** eingeklappte Akkordeons bleiben fokussierbar; Ankündigungsleiste rotiert in `aria-live`; Formularfelder ohne sichtbaren Fokus und mit 1,25:1-Rahmen; einige Textfarben knapp unter 4,5:1; Suche/Drawer ohne Fokusfalle.
- **Performance:** Produktkarte war Client-Komponente (53 Produktobjekte wurden hydriert); LCP-Bild der Produktseite doppelt vorgeladen; Hero-Video (1,1 MB) startete sofort auf jedem Gerät; Stripe im Checkout statisch importiert; Listing-Seiten werden pro Aufruf gerendert.

### 2.4 Wettbewerbsrecherche (Blume2000, Fleurop, Bloom & Wild, Colvin, Flowerbx, Farmgirl, Bouqs, Venus et Fleur, MO Blumen Wien)
Übertragbare Prinzipien, nach erwarteter Wirkung:
1. „Kommt es an, wann, was kostet es“ direkt beim Preis beantworten (PLZ → frühester Termin + Liefergebühr auf der Produktseite).
2. Liefertage als antippbare Chips statt Kalender, frühester vorausgewählt.
3. Echte Bestellfrist in einer globalen Leiste (nur mit bestätigten Zeiten).
4. Größen als Preiskacheln mit greifbarem Maß und empfohlener Größe.
5. Bezirksgebühr vor dem Checkout zeigen; 0 € als Vorteil verkaufen. Wiener Mitbewerber MO Blumen verlangt 10/15 € und hat weder PLZ-Check noch Datumswahl noch Kartenfeld auf der Produktseite – Blumoras 0/3,99/7,99 € und die inkludierte Karte sind echte Vorteile.
6. Inkludierte Grußkarte vor dem Warenkorb sichtbar und beschreibbar.
7. Mobile Sticky-Leiste mit Preis, Datum, CTA.
8. Drei bis vier kuratierte Extras in der Kaufbox.
9. Ehrlicher Erwartungshinweis neben dem CTA („jeder Strauß ein Unikat“).
10. Hero: eine Zeile, ein CTA, konkrete Lieferfakten; kein Karussell.
11. Navigation nach Absicht (Anlässe, Preisgrenzen).
12. Gast-Checkout als Standard.

### 2.5 Markenrecht (Schnellprüfung, keine Rechtsberatung)
- **„BLOOMERY“ ist eine eingetragene EU-Wortmarke** (EUTM 017953364, Bloomery AB, Malmö; Klassen 31, 35, 39, 44: Blumen, Online-Blumenhandel, Blumenauslieferung, Floristen-Dienstleistungen; eingetragen 2019, läuft bis 2028, 2026 noch gepflegt). Gilt in Österreich. **Die Domain bloomery.at ist damit ein reales Risiko.**
- „Blumora“: keine Treffer im DPMA-Register (DE/EU/IR-EU) für Blumora/Blumoria; „BLOOMORA“ (EUTM 019076587) nur für Klassen 3/8/21. Nicht geprüft: österreichisches Register (see.ip), TMview, Firmenbuch.
- `blumora.at` zeigt bereits per DNS auf Netlify, ist dort aber noch nicht als Domain hinterlegt (kein Zertifikat). `blumora.com` steht zum Verkauf, `blumora.de` ist vergeben.

### 2.6 Lighthouse-Basis (mobil, Live-Seite, vor Zyklus 2)
| Seite | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | Gewicht |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 81 | 100 | 100 | 100 | 1,2 s | 2,7 s | 590 ms | 0 | 2 342 KiB |
| `/blumen` | 73 | 100 | 100 | 100 | 1,2 s | 3,4 s | 770 ms | 0 | 930 KiB |
| `/produkt/red-passion` | 82 | 100 | 100 | 100 | 1,0 s | 3,1 s | 480 ms | 0 | 823 KiB |

### 2.7 Visuelle Prüfung (8 Viewports, Live-Seite vor Zyklus 2)
Wichtigste Funde: Hero-Textspalte auf Handys abgeschnitten (424 px breit bei 390 px Viewport), Preis in der 2-spaltigen Produktkarte aus der Karte gedrückt, Toolbar bei 320 px, PLZ-Karte auf `/lieferung` abgeschnitten, Newsletter-Feld kollabiert, „Über uns“ bricht bei 1024 px um, Karussells schnappen an den Rand, Cookie-Sheet verdeckt 50–83 % des Handy-Bildschirms, nur 2 Spalten auf Tablets, einzelne Datumsoption in 3-Spalten-Raster, Stockfotos (Floristin, Innenhof) auf Über uns/Lieferung. Alle in Zyklus 2 behoben (Abschnitt 4).

### 2.8 Lokaler Bildoptimierer (Fund beim Testen)
Nach vielen abgebrochenen Bildanfragen (schnelle Seitenwechsel bei kaltem Cache) kann `next start` eine einzelne `/_next/image`-Anfrage dauerhaft hängen lassen; das `load`-Ereignis der Seite kommt dann nie. Das erklärt die früheren CI-Timeouts im a11y-Lauf. Live nicht betroffen (dort liefert Netlifys Bild-CDN); in den Tests durch das begrenzte Warten in `gotoPage` abgefangen. Auf frischem Server nicht reproduzierbar.

## 3. Priorisierte Probleme

| Prio | Problem | Status |
| --- | --- | --- |
| P1 | CI instabil (Fonts, a11y-Timeout) | behoben (Zyklus 1), Ursache siehe 2.8 |
| P1 | Erfundene Bewertungen, falsche Studio-/Zustell-/Verpackungsaussagen, Abo mit erfundenen Preisen | behoben (Zyklus 1) |
| P1 | Same-Day-Versprechen ohne Bestätigung (Navigation, FAQ, Landingpage, Filter) | entfernt (Zyklus 2), `sameDayEnabled=false` |
| P1 | Gutschein WILLKOMMEN10 und Newsletter ohne Grundlage | in Zyklus 2 deaktiviert; **von den Inhabern bestätigt, seit Zyklus 3 wieder aktiv** |
| P1 | Abgeschnittene Inhalte auf Handys (Hero, Produktkarte, Lieferseite) | behoben (Zyklus 2) |
| P1 | Unbekannte URLs lieferten 200 statt 404; leere Kategorien und Platzhalterseiten im Index | behoben (Zyklus 2) |
| P1 | Admin-Login ohne wirksames Limit, Standardpasswort in Produktion möglich | behoben (Zyklus 2) |
| P1 | Impressum, AGB, Datenschutz, Widerruf nur Platzhalter | **offen – braucht Firmendaten und geprüfte Rechtstexte**; Seiten sind `noindex` |
| P1 | Domain `bloomery.at` kollidiert mit EU-Marke „BLOOMERY“ | **offen – Entscheidung der Inhaber** (2.5) |
| P2 | Tastatur-/Screenreader-Mängel (Akkordeon, Dialog-Fokus, Laufband, Kontraste, Fokusringe) | behoben (Zyklus 2) |
| P1 | Kontakt-/Firmenformular auf Live-Seite ohne Zustellweg; Erinnerung und Login versprachen Mails, die nie kämen | behoben (Zyklus 3) – endgültig erst mit Datenbank + Resend |
| P2 | Listing-Seiten werden je Anfrage gerendert (`/blumen`, Kategorien, `/lieferung`) | offen |
| P2 | Bestellspeicher als ein Dokument (Race bei gleichzeitigen Bestellungen im JSON-Store) | offen – vor Go-live Postgres aktivieren |
| P3 | Newsletter ohne Double-Opt-in (derzeit abgeschaltet), Cormorant-Italic-Preload, Mega-Menü-Spalten | offen |

## 4. Implementierte Verbesserungen

### Zyklus 1 – Stabilität und Wahrheit (2026-11-15)
- **Schriften selbst gehostet** (`src/fonts/`, Manrope + Cormorant Garamond als Variable Fonts, SIL OFL): kein Google-Abruf mehr beim Build oder im Browser.
- **`gotoPage` in den Tests** wartet auf `domcontentloaded` und gibt `load` höchstens 20 s.
- **Bewertungen geleert**, **Abo ausgeblendet**, **Texte korrigiert** (Startseite, Über uns, Lieferseite, FAQ).

### Zyklus 2 – Audit-Ergebnisse (2026-11-15)
**Startseite**
- Hero zeigt drei belegte Fakten (Sträuße ab dem tatsächlich niedrigsten Preis, Lieferung in ganz Wien, Grußkarte inklusive) und die PLZ-Prüfung; Textspalte auf Handys nicht mehr abgeschnitten.
- Reihenfolge: Hero → Vorteile → Sortiment → Anlässe (eine kompakte Reihe) → Geschenkfinder → Kollektionen → Saison → Ablauf → Handwerk → FAQ. Galerie und Extras-Teaser entfernt (doppelten Inhalte), „So funktioniert es“ auf Handys als kompakte Liste.
- Hero-Video lädt erst nach dem `load`-Ereignis, nicht bei „Daten sparen“, 2G/3G oder reduzierter Bewegung.

**Shop und Produktseite**
- Produktkarte ist Server-Komponente (nur der Merken-Knopf ist Client-Code); Name und Preis untereinander im 2-Spalten-Raster; 3 Spalten ab Tablet.
- Zonennamen („Wien Zone 2“) werden Kund:innen nicht mehr gezeigt, stattdessen PLZ und Ort.
- Größenauswahl entfällt bei Produkten mit nur einer Größe; Badge „Beliebt“ heißt „Empfohlen“ (keine Verkaufszahlen vorhanden); Datumsauswahl füllt die Breite; widersprüchlicher Hinweis bei nicht belieferter PLZ entfernt.
- Pflanzen, Boxen und Kränze werden nicht mehr als „Strauß“ angesprochen.
- Stripe-Formular wird erst im Zahlungsschritt geladen.

**SEO**
- `pageMetadata()` (`src/lib/metadata.ts`): Titel, Beschreibung, Canonical und Open Graph je Seite aus einer Quelle; vorher erbten fast alle Seiten Canonical und OG der Startseite.
- Echte 404 für unbekannte Kategorien/Anlässe (Route-Layouts), `noindex` für leere Kategorien, gefilterte Listen und Platzhalterseiten; Sitemap enthält nur indexierbare URLs und kein erfundenes `lastModified`.
- Strukturierte Daten: `OnlineStore`; Angebote `OutOfStock`, solange Bestellen gesperrt ist.

**Wahrheit / Recht**
- Same-Day überall entfernt, Gutschein und Newsletter-Anmeldung abgeschaltet, Instagram-Link und Öffnungszeiten ohne Daten ausgeblendet, Zahlungslogos im Footer nur bei aktiver Kasse.
- Stockfotos (Floristin, Innenhof, Verpackung) durch Fotos aus dem Sortiment ersetzt.
- Cookie-Sheet erscheint nur noch, wenn ein einwilligungspflichtiges Tool konfiguriert ist (`src/components/consent/config.ts`); über den Footer bleibt es erreichbar.
- Navigation „Geschenksets“ heißt „Extras“ (es gibt nur Extras, keine Sets).

**Sicherheit** (Details `docs/SECURITY.md`)
- Rate-Limit vertraut nur dem Netlify-IP-Header, mit Größenbegrenzung; Admin-Login 5 Versuche / 10 min; Logout nur per POST.
- Produktion lehnt Standard- und zu kurze Admin-Passwörter ab; Signaturschlüssel wird abgeleitet (**alle Admin-Sitzungen wurden dadurch einmalig abgemeldet**).
- Bestellabfragen antworten einheitlich mit 404; Kontakt- und Firmenanfragen laufen über den Store, mit Honeypot und Admin-Mail.
- CSP ergänzt (`frame-ancestors`, `base-uri`, `form-action`, `object-src`), Cache-Header für Bilder und Videos.

**Barrierefreiheit**
- Fokusfalle, Escape und Fokus-Rückgabe für Warenkorb-Drawer und Suche (`src/lib/use-focus-trap.ts`); eingeklappte Akkordeon-Inhalte sind für Tastatur und Screenreader verborgen.
- Laufband oben pausiert bei Hover, Fokus und per Knopf; kein `aria-live` mehr.
- Sichtbare Fokusringe und kontrastreichere Feldrahmen (`line-strong`); Textfarben `ink-soft`, `moss`, `warn` auf ≥ 4,5:1 angehoben.
- Pfeiltasten in allen Radiogruppen (`src/lib/roving-radio.ts`).

### Zyklus 3 – Ehrliche Funktionen ohne Infrastruktur, Checkout (2026-11-15)
Anlass: Auf Netlify ist das Dateisystem zur Laufzeit schreibgeschützt und es ist weder Datenbank noch Mail-Anbieter eingerichtet. Kontakt- und Firmenanfragen endeten deshalb in einer Fehlermeldung, Erinnerungen und Login-Links wären nie angekommen.
- **Anfragen** (`src/lib/inquiries.ts`): gelten als zugestellt, wenn sie gespeichert **oder** gemailt wurden. Geht beides nicht, antwortet die API mit 503 und das Formular bietet einen E-Mail-Link mit dem bereits getippten Text an.
- **Anlass-Erinnerung und Kundenkonto** (`src/lib/capabilities.ts`): zeigen „in Kürze verfügbar“ statt eines Formulars, solange Speicher und Mailversand fehlen; die Erinnerungsseite ist dann `noindex`. Interner Hinweis „AUTH_SECRET fehlt“ nicht mehr öffentlich sichtbar.
- **Checkout:** schlanker Footer (nur Kontakt und Rechtliches), Zonenname entfernt, Vor-/Nachname und Straße/Hausnummer nebeneinander auf Handys, kein Toast mehr über dem Warenkorb-Drawer.
- **Laufband oben:** vier kurze Aussagen statt zwei abgeschnittener Sätze.
- **Tippflächen** unter 24 px vergrößert (Abschnittslinks, Brotkrumen, Footer).
- **Build:** Turbopack-Warnung beseitigt (Test-Overlay wird nicht mehr getract); Favicon von 66 KB auf 8,6 KB.
- Dokumentiert in `docs/DEPLOYMENT.md` („Was ohne Datenbank und Mail-Anbieter passiert“).
- **Gutschein WILLKOMMEN10 (10 % ab 40 €) und Newsletter wieder aktiv** – auf Wunsch der Inhaber. Die Newsletter-API antwortet ohne Datenspeicher mit 503 („Anmeldung in Kürze möglich“), statt Adressen zu verlieren.

### Zyklus 4 – Stripe (2026-11-15)
- **Integrationsplan** mit Stripes Planer (`stripe tools plan`, abgeschlossen): Payment Intents + Payment Element mit eigenem Checkout – entspricht der bestehenden Integration. Grundsätze laut Plan: Link und dynamische Zahlungsarten an.
- **SDKs aktualisiert:** `stripe` 23.1 (API-Version 2026-10-28.endive), `@stripe/stripe-js` 10.3, `@stripe/react-stripe-js` 7.1.
- **Kleinunternehmer:** Laut Inhabern keine Umsatzsteuer. „inkl. MwSt./USt.“ an neun Stellen ersetzt durch „Endpreis“ bzw. den Hinweis nach § 6 Abs. 1 Z 27 UStG (`src/lib/vat.ts`, Footer, Warenkorb, Checkout, Bestellseite, Mails). **Wortlaut vom Steuerberater bestätigen lassen.** Stripe Tax bleibt aus, bis die Umsatzgrenze überschritten wird (Anleitung in `docs/PAYMENTS.md`).
- **Payment Element** mit Österreich, Name und E-Mail vorbelegt (vorher riet Stripe das Land aus der IP und verlangte z. B. eine US-Postleitzahl).
- **Chargebacks:** `charge.dispute.created` schickt eine Admin-Mail mit Antwortfrist.
- `docs/PAYMENTS.md`: eingeschränkter Schlüssel (`rk_…`) mit Mindestrechten für Live, Webhook-Events, Stripe-Tax-Umstieg.

### Zyklus 5 – Impressum und Umzug auf blumora.at (2026-11-15)
- **Impressum** mit den Angaben der Inhaber (Betreiber, Anschrift, Kontakt, Online-Streitbeilegung, Urheberrecht, Haftung; Text von fairesRecht.at inkl. Quellenangabe). Die Seite ist jetzt indexierbar. Leere Felder (UID, Gewerbebehörde, Mitgliedschaften, Berufsbezeichnung) sind weggelassen – **Gewerbebehörde und WKO-Mitgliedschaft sind bei einem Gewerbe Pflicht und müssen nachgetragen werden.**
- Links in Admin-Texten (URLs, E-Mail, Telefon, `[Text](URL)`) werden klickbar (`InlineText` in `src/components/content/prose.tsx`).
- Kontaktdaten in den Einstellungen: office@blumora.at, Telefon, Firmensitz (Kontaktseite: „Kein Ladengeschäft“).
- **Domain:** HTTPS-Zertifikat für blumora.at durch die Inhaber in Netlify erneuert. `siteUrl` und `NEXT_PUBLIC_SITE_URL` auf https://blumora.at; bloomery.at leitet dauerhaft (308) auf blumora.at weiter, `/api/*` bleibt auf der alten Domain für Webhooks erreichbar.

### Zyklus 6 – Neon und Live-Betrieb (2026-11-16)
- **Datenbank:** Neon-Projekt `bitter-truth-13396825` (Region US-Ost/Ohio, von den Inhabern so bestätigt – liegt nahe an Netlifys Funktionsregion). `DATABASE_URL` (gepoolt) ist bei Netlify als Secret hinterlegt. Der Shop nutzt dafür den HTTP-Treiber `@neondatabase/serverless`.
- **Kurier:** RiderX-Live-API-Zugang ist bei RiderX angefragt. Bis dahin werden Fahrer manuell im Kundenportal bestellt; `RIDERX_AUTO_BOOK=false`, Live-Server und Abholadresse sind bei Netlify gesetzt.
- **Impressum:** Gewerbebehörde und WKO-Mitgliedschaft vorerst zurückgestellt (Inhaber).

### Zyklus 7 – Mailversand, Floristen-Auftrag, Admin-Anmeldung (2026-11-16)
- **Mail:** SMTP über das eigene Postfach office@blumora.at (`SMTP_*`, Passwort als Secret). Pro bezahlter Bestellung geht ein Auftragszettel ohne Preise und Kundendaten an `MAIL_FLORIST`. `MAIL_REDIRECT_TO` leitet bis zum Start alle Mails an eine Testadresse um. Im Admin gibt es „Test-Mails senden“ mit einer Beispielbestellung.
- **Deploy:** Turbopacks Build-Dateicache speicherte die Build-Umgebung samt `SMTP_PASS`; Netlifys Secret-Scan brach den Deploy ab. Der Cache ist jetzt aus (`turbopackFileSystemCacheForBuild: false`), der Scan bleibt aktiv und meldet 0 Treffer.
- **Admin-Anmeldung (Fehler live):** Auf Netlify sieht eine API-Route die interne Deploy-Adresse statt blumora.at. Die Weiterleitung nach dem Login zeigte deshalb auf eine fremde Adresse, die der Browser wegen `form-action 'self'` blockierte – nach „Anmelden“ passierte sichtbar nichts. Alle Weiterleitungen aus API-Routen (Admin-Login/-Logout, Kunden-Login/-Logout, Erinnerung bestätigen/abmelden) sind jetzt relativ (`redirectLocal`).
- **Anmeldeseite:** klare Meldungen für falsches Passwort (mit verbleibenden Versuchen), Sperre nach 5 Versuchen (mit Wartezeit statt Textseite), „Wird geprüft …“ beim Absenden, Hinweis nach 12 s ohne Antwort, Passwort-anzeigen-Schalter; Leerzeichen um ein eingefügtes Passwort werden ignoriert.

### Zyklus 8 – Mails mit Fotos, Floristen-Budget, Grußkarten „Kommt bald!“ (2026-11-16)
- **Mails:** Bestellbestätigung und Auftragszettel zeigen das Produktfoto (über den Bild-Dienst, ~25 KB). Der Auftragszettel nennt pro Strauß und Extra das Einkaufsbudget netto und die Summe; fehlt ein Wert, steht „nicht hinterlegt“ statt einer Schätzung.
- **Floristen-Budget:** Werte aus „Blumora_Preiskalkulation.xlsx“ (Spalte „Einkauf Dody (netto)“), 146 Größen + Teddy und Duftkerze; alle Verkaufspreise der Tabelle stimmen mit dem Shop überein. Love Deluxe und Blue Bouquet kosten inzwischen wie die Rosensträuße → Rosen-Budgets übernommen (Inhaber bestätigen lassen). Gespeichert in der Datenbank, nicht im (öffentlichen) Repository; Admin-Seite zum Pflegen und Importieren. Kundenansichten entfernen das Budget.
- **Grußkarten:** Schalter `greetingCard.enabled` (fehlt = aus). Produktseite, Warenkorb und Checkout zeigen „Kommt bald!“, der Server verwirft Kartentexte, Mails enthalten keine Karte. Alle Texte, die eine Karte versprachen, sind angepasst.
- **Inhalts-Migrationen:** Seit Neon werden Inhalte aus `/content` nur noch für fehlende Dokumente übernommen. `src/lib/content-migrations.ts` überträgt gezielte Textänderungen einmalig in die Datenbank (Admin-Änderungen bleiben unberührt).

### Zyklus 9 – Stripe live vorbereitet (2026-11-16)
- **Inhaber-Setup (Browser-Assistent):** Live-Modus, Zahlungsmethoden Karten, Apple Pay, Google Pay, Amazon Pay, Link, EPS, Klarna; Domain blumora.at verifiziert; Webhook mit den vier Events (API 2026-10-28); eingeschränkter Schlüssel (PaymentIntents schreiben, Charges lesen). Kontoverifizierung bei Stripe noch offen.
- **Code-Abgleich:** nur `paymentIntents.create/retrieve` und Webhook-Signaturprüfung über den Raw Body – passt zum eingeschränkten Schlüssel. Einzige Ausnahme: das Blumen-Abo nutzt Checkout Sessions (derzeit aus).
- **Sicherheitslücke geschlossen:** Ohne Stripe-Schlüssel fiel ein Produktions-Build auf den Test-Anbieter zurück, der Bestellungen sofort als bezahlt markiert. Jetzt bietet er dann keine Zahlungsart an (`PAYMENTS_ALLOW_MOCK=true` nur für die E2E-Tests).

### Zyklus 10 – Rechtstexte und Widerrufsfunktion (2026-11-16)
- **AGB, Datenschutzerklärung, Widerrufsbelehrung** der Inhaber eingebaut (Stand 16.11.2026). Gegen den Shop geprüft: Liefertage Mo–Sa, drei Zeitfenster und 23 Bezirke stimmen. Platzhalter der Datenschutzerklärung mit belegbaren Angaben gefüllt (Stripe, Netlify und Neon mit DPF laut deren Datenschutzseiten, tatsächliche Cookies/Speicher, keine Analyse-Dienste, eigener Mailversand); ergänzt um Kundenkonto und Bewertungen. Migration ersetzt in der Datenbank nur Seiten, die noch Platzhalter sind.
- **Widerrufsfunktion „Vertrag widerrufen“** (`/vertrag-widerrufen`, `POST /api/withdrawals`): Name, E-Mail, Bestellnummer, optional Waren → „Widerruf bestätigen“; Eingangsbestätigung mit Datum/Uhrzeit per Mail und auf der Seite, Kopie an MAIL_ADMIN, Speicherung in `withdrawals`. Links im Footer, auf der Widerrufsseite und der Bestellseite.
- **Checkout:** Hinweis „kein Widerrufsrecht für Schnittblumen (§ 18 Abs. 1 Z 4 FAGG)“ und AGB-Verweis jetzt auch direkt beim Stripe-Button „Jetzt bezahlen“.

### Zyklus 11 – Floristen-Auftrag vereinfacht (2026-11-16)
- **Budget-Korrektur (Inhaber):** Der Floristik wird der Listenpreis „Einkauf Dody (Liste)“ als **Max. Budget** genannt (z. B. Red Rose Bouquet S 38,00 €); den 20 %-Nachlass rechnet Dody separat ab, er erscheint nirgends in der Mail. Startwerte neu verschlüsselt (gleicher Schlüssel).
- **Mail:** Größe als S/M/L/XL, „Max. Budget“ ohne „netto“, kurzer Hinweis „Bitte so binden wie auf dem Foto“, Extras mit Foto unter „Dazu“.

### Zyklus 12 – Test-Mail-Empfänger, Newsletter-Double-Opt-in (2026-11-16)
- **Admin:** Empfänger der „[Beispiel]“-Mails frei wählbar (nur diese Mails umgehen MAIL_REDIRECT_TO).
- **Newsletter:** Double-Opt-in mit Bestätigungsseite (Knopf statt Link), Abmeldeseite, Status im Admin, CSV nur bestätigte Adressen. Die Newsletter-Checkbox in der Kasse wurde bisher nirgends verarbeitet – sie startet jetzt die Bestätigung.
- **Live-Stand:** Bestellsperre wurde von den Inhabern aufgehoben; Stripe live.

### Zyklus 13 – Same-Day bis 19:00 (2026-11-16)
- **Inhaber-Entscheidung:** Same-Day in allen Wien-Zonen bis 18:30 Uhr (zuerst 19:00, auf Wunsch der Inhaber auf 18:30 vorgezogen), für alle Sträuße; Bestellungen für Folgetage ohne Bestellschluss (23:59). FAQ „Kann ich heute noch …“ entsprechend. Umgesetzt im Repo und per Inhalts-Migration in der Datenbank. (Dodys Website nennt keine Öffnungszeiten; Vorgabe der Inhaber übernommen.)
- Checkout-Übersicht zeigt nur lieferbare Daten (halb eingetippte Daten wie „0026-11-16“ erschienen dort als „Di., 16. Nov.“).
- Admin: Test-Mails einzeln wählbar (Alle, Partner, Kundenbestellung, Bestelleingang).

### Go-Live (2026-11-16)
- Erste echte Bestellung 18:05 Uhr: angelegt (201), per Stripe bezahlt, Bestätigung und Webhook je 200 (Netlify-Logs). Eine frühere Bestellung um 17:30 Uhr wurde nicht bezahlt.
- Dody bekam keine Mail, weil `MAIL_REDIRECT_TO` noch alle Mails an die Testadresse umleitete. Variable auf Wunsch der Inhaber gelöscht; ab dem nächsten Deploy gehen Auftrag, Kundenbestätigung und interne Mail an die echten Empfänger.
- Admin: unbezahlte Bestellungen zählen nicht mehr als „offen“ (Filter „Nicht bezahlt“, Warnhinweis auf der Detailseite).
- Admin: „Mails erneut senden“ auf der Bestellseite (nur bezahlte Bestellungen; Alle, Partner, Kund:in oder Bestelleingang; an die echten Empfänger, mit Rückfrage, Eintrag im Verlauf). Fehlt einer älteren Bestellung das Budget, wird es dabei aus der Budgetliste ergänzt.
- Optional „Selbst ausliefern“ an gewählten Wochentagen (Einstellungen → Zustellung): kein automatischer Fahrer, Hinweis in Admin, Partner- und interner Mail. Standard: nichts angekreuzt, also immer Fahrer.
- Rosensträuße (12 Produkte mit fester Rosenzahl): neue Größen XXL (61 Rosen, 175,90 €) und XXXL (99 Rosen, 250,90 €) laut Preiskalkulation; Rosenzahl je Größe als „Stiele“ hinterlegt und in der Partner-Mail angezeigt („XXL · 61 Stiele“), weil Dodys eigene Größen anders zählen. Budgets 170,41 € / 247,96 € verschlüsselt; gespeicherte Budgets werden um neue Größen aus den Startwerten ergänzt. DB-Migration `2026-11-17-rose-sizes-xxl-xxxl`. Größenauswahl bei 5+ Größen auf dem Handy zweispaltig.
- Regel der Inhaber: Auf dem Foto dürfen weniger Rosen sein als geliefert, nie mehr. Red Rose Bouquet hat jetzt ein Foto pro Größe (S 9, M 13, L 18, XL 32, XXL ~45–50 vorhandenes Foto, XXXL ~57 Rosen sichtbar; KI-Bilder mit Higgsfield, nachgezählt). Die Galerie zeigt zuerst das Foto der gewählten Größe („Größe Klein“), Bestellung und Partner-Mail verwenden es ebenfalls. DB-Migration `2026-11-17-red-rose-size-photos`.
- Feedback-Runde (17.11.): Login-Link wurde auf Netlify oft nicht verschickt (Mail ohne Warten auf das Ergebnis) – jetzt mit `after()`. Klarna und EPS über Stripe eingeschaltet (waren in den Shop-Einstellungen aus; Migration `2026-11-17-klarna-eps-via-stripe`). Same-Day-Zeitfenster nur noch, wenn mindestens 2 Stunden bis Fensterende bleiben (vorher 1 Stunde). Farbauswahl als Pflichtfeld für Tulpen und Adventskränze (Migration `2026-11-17-color-options`, im Admin pflegbar); Feld „Wünsche an unsere Florist:innen“ auf der Produktseite, getrennt vom Lieferhinweis – erscheint in Warenkorb, Bestellung, Admin, Kunden- und Partner-Mail.
- Feedback-Runde 2 (17.11.): Partner-Mail „fertig zur Abholung“ variabel (Fensterbeginn, bei laufendem Fenster jetzt + 60 min, auf Viertelstunde gerundet). Pflichtfelder im Checkout mit * markiert (waren schon Pflicht). Newsletter-Häkchen im Checkout trägt sofort ein (ohne Bestätigungsmail, Einwilligung mit Bestellnummer und Zeit dokumentiert). Bestellübersicht zeigt die Lieferadresse. Mobile Schrittanzeige anklickbar + „Zurück“. Zahlungsarten mit Marken-Logos (simple-icons, CC0), EPS heißt „Online-Überweisung (eps)“. Wien: stündliche Lieferfenster 9–22 Uhr (Migration `2026-11-17-hourly-windows`).
- Größen-Fotos für alle 12 Rosensträuße (S bis XXXL): 49 KI-Bilder (Higgsfield, Nano Banana 2.1) plus 14 vorhandene Fotos; jedes Bild nachgezählt, nie mehr Rosen als geliefert. Für Blaue Liebe M, Rot & Weiß Mix L und Rosenkuss XL vorerst das Foto der nächstkleineren Größe (KI traf die Zahl nicht). Migration `2026-11-17-rose-size-photos`. Verbrauch ca. 144 Credits.
- Galerie bleibt in der gewählten Größe: Bei Rosensträußen zeigt die Produktseite nur noch das Foto der gewählten Größe und eine daraus geschnittene Nahaufnahme (`ProductSize.detailImage`, `<foto>-nah.jpg`, im Admin pflegbar; Migration `2026-11-17-rose-size-closeups`). Wischen springt nicht mehr zu größeren Sträußen.
- Startseite (Feedback „mehr Blumen“, „wirkt wie Kleidung bestellen“): neues Startbild mit mehreren üppigen Sträußen statt einer Vase im leeren Raum (Higgsfield, 2 Bilder, ca. 4 Credits). Der alte Video-Loop zeigte den alten Strauß und entfällt (Migration `2026-11-17-hero-more-flowers`, nur wenn im Admin kein anderes Bild gewählt ist). Open-Graph-Bild ebenfalls neu.
- Adventskränze: Lila und Beige gerade und flach auf der Kommode neu erzeugt (vorher schräg von oben, ca. 4 Credits); Foto mit über die Kante hängendem Kranz und zwei schräge Doppelbilder entfernt (Migration `2026-11-17-advent-photos`).
- Mehr Farbe (Feedback „alles eintönig“): neue Farbfelder Blush, Peach, Salbei, Lavendel (`globals.css`, `src/lib/accents.ts`). Farbige Icon-Kreise in Trust-Leiste und „So funktioniert es“, Geschenk-Finder auf Peach, Kollektionen auf Salbei, Adventszeit als weinroter Block, Newsletter auf Blush, Eyebrows in Rosé. Kontraste per axe geprüft (E2E grün).
- Red Passion: zweites Foto je Größe als Wien-Straßenszene mit Bim statt Zoom (Klein bis Groß in der Hand, XL bis XXXL von einem Mann auf der Schulter getragen). `ProductSize.detailAlt` für die Bildbeschreibung. Rosen nachgezählt: S 8/9, M 12/15, L ca. 21/25, XL ca. 33/41, XXL ca. 37/61, XXXL ca. 50–60/99 (erster XXXL-Versuch mit ca. 100 Rosen verworfen). Ca. 18 Credits inkl. Muster. Migration `2026-11-17-red-passion-wien-photos`.
- Neue Regel der Inhaber: Auf dem Foto höchstens so viele Rosen wie geliefert und höchstens 4 weniger. Red-Passion-Wien-Fotos XL–XXXL lagen weit darunter; Nachversuche (genau mit Markierungen gezählt: XXL 39 bzw. 65, XXXL 73–77 bzw. 90) trafen den Bereich nicht – Generierung auf Wunsch gestoppt. Ergebnis: kein zweites Foto mehr bei XL–XXXL, keine gezoomte Nahaufnahme mehr als zweites Foto bei allen 12 Rosensträußen; nur Red Passion Klein–Groß behalten das Wien-Foto (Migration `2026-11-17-no-zoom-second-photos`). Offen: Hauptfotos Groß–XXXL der Rosensträuße liegen ebenfalls mehr als 4 Rosen unter der Liefermenge.
- SEO-Schnellmaßnahmen: H1 der Startseite ist jetzt „Blumenversand Wien“ (Markenzeile bleibt als große Überschrift), Search-Console-/Bing-Verifizierung per `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`, Rosenstrauß-Texte „vier Größen“ → „sechs Größen“ (Migration `2026-11-17-rose-texts-six-sizes`). Stand: Sitemap mit 92 URLs, robots.txt ok, Canonical/Meta/Product- und FAQ-Schema vorhanden; in der Websuche noch keine Treffer für blumora.at (Search Console fehlt).

## 5. Testergebnisse

Nur tatsächlich ausgeführte Läufe.

| Datum | Was | Ergebnis |
| --- | --- | --- |
| 2026-11-15 (Z1) | `tsc`, `eslint`, Unit, `next build`, Playwright lokal im CI-Modus | grün, 119 Unit-Tests, 29/29 E2E |
| 2026-11-15 (Z2) | `tsc --noEmit`, `eslint . --max-warnings=0` | grün |
| 2026-11-15 (Z2) | Unit (Vitest) | 171/171 (neu: Rate-Limit, Admin-Auth, Sicherheits-Routen) |
| 2026-11-15 (Z2) | `next build` (Produktionsinhalte) | grün, 104 statische Seiten; 1 bekannte Turbopack-Warnung (Abschnitt 7) |
| 2026-11-15 (Z2) | Playwright E2E + axe lokal im CI-Modus (Build mit Test-Katalog) | 29/29 |
| 2026-11-15 (Z2) | Overflow-Scan, 19 Seiten × 320/390/768 px | keine horizontale Überbreite |
| 2026-11-15 (Z2) | Live nach Deploy: 404 für unbekannte Kategorie/Anlass, `noindex` auf Impressum und leerer Kategorie, Sitemap 87 URLs, `POST /api/orders` → 503, CSP-Header | wie erwartet |
| 2026-11-15 (Z2) | Lighthouse mobil live (3 Seiten) | Perf 91 / 96 / 91, A11y / BP / SEO je 100 |
| 2026-11-15 (Z3) | `tsc`, `eslint`, Unit | grün, 172/172 |
| 2026-11-15 (Z3) | Playwright E2E + axe im CI-Modus | 29/29 |
| 2026-11-15 (Z3) | Checkout-Durchlauf lokal bei 390 px bis zum Zahlungsschritt (Mock), Fehlerzustände Schritt 1 und 4 | läuft durch, Screenshots gesichtet |
| 2026-11-15 (Z3) | Newsletter-API (Speichern, 503 ohne Speicher, Honeypot), Gutschein-Prüfung WILLKOMMEN10 (gilt ab 40 €) | Unit 175/175, lokal per API geprüft; E2E 29/29 |
| 2026-11-15 (Z4) | Echte Stripe-Testzahlung lokal (Testkarte 4242, Webhook über `stripe listen`): Bestellung bezahlt; Erstattung → `refunded`; Chargeback → Admin-Alarm; alle Webhooks 200 | bestanden |
| 2026-11-15 (Z4) | `tsc`, `eslint`, Unit 175/175, E2E 29/29 | grün |
| 2026-11-15 (Z3) | Formular-Rückfall per simuliertem 503, Erinnerungs-/Konto-Hinweis im Produktionsbuild | wie erwartet |
| 2026-11-16 (Z7) | Lokaler SMTP-Empfänger: Kunde, Admin und beide Floristen-Adressen erhalten ihre Mail | bestanden |
| 2026-11-16 (Z7) | Netlify-Deploy mit `SMTP_PASS` nach Abschalten des Turbopack-Caches: Secret-Scan 8.761 Dateien | 0 Treffer, live |
| 2026-11-16 (Z7) | Live: `POST /api/admin/login` mit falschem Passwort → Weiterleitung auf `…netlify.app` (Fehler nachgestellt) | behoben, siehe Zyklus 7 |
| 2026-11-16 (Z7) | `tsc`, `eslint`, Unit 194/194, `next build`, Playwright E2E + axe 30/30 | grün |
| 2026-11-16 (Z8) | `tsc`, `eslint`, Unit 205/205, `next build`, Playwright E2E + axe 30/30 | grün |
| 2026-11-16 (Z8) | Mail-Vorschau (Kunde, Floristik) gerendert, Fotos laden vom Live-Bild-Dienst | gesichtet |
| 2026-11-16 (Z9) | Live vor Deploy: `/api/payments/methods` → Anbieter „mock“, Webhook → 404 „not configured“ (Stripe-Variablen erst nach letztem Deploy gesetzt) | Befund |
| 2026-11-16 (Z9) | `tsc`, `eslint`, Unit 208/208, `next build`, Playwright E2E + axe 30/30 | grün |
| 2026-11-16 (Z10) | `tsc`, `eslint`, Unit 215/215, `next build`, Playwright E2E + axe 38/38 (neu: Rechtsseiten, Widerrufsfunktion) | grün |
| 2026-11-16 (Z12) | `tsc`, `eslint`, Unit 221/221, `next build`, Playwright E2E + axe 40/40 (inkl. Newsletter-Seiten, Admin-Test-Mail-Feld) | grün |
| 2026-11-15 (Z2) | Sichtprüfung per Screenshot (Start, Produktseite, Lieferung, Über uns; 390–1440 px) | abgeschnittene Inhalte behoben |

Nicht ausgeführt: Tests mit echten Zahlungen, RiderX-Livebuchung, Mailversand über Resend (keine Zugangsdaten bei Netlify).

## 6. Messwerte vor/nach

| Messung | Vorher | Nachher |
| --- | --- | --- |
| Font-Dateien (Build) | über Google, je Schnitt | 3 lokale Dateien, 102 KB gesamt |
| CI-Erfolgsquote | 9/14 Läufe | Zyklus 1 und 2 beide grün |
| Favicon (`icon.png`) | 66 KB (512 px) | 8,6 KB (96 px) |
| Lighthouse mobil `/` | Perf 81, LCP 2,7 s, TBT 590 ms, 2 342 KiB | Perf **91**, LCP 3,1 s, TBT 100 ms, 2 300 KiB (davon 1 093 KiB Hero-Video, lädt nach `load`) |
| Lighthouse mobil `/blumen` | Perf 73, LCP 3,4 s, TBT 770 ms | Perf **96**, LCP 2,6 s, TBT 50 ms |
| Lighthouse mobil `/produkt/red-passion` | Perf 82, LCP 3,1 s, TBT 480 ms | Perf **91**, LCP 3,4 s, TBT 130 ms |
| Seiten mit horizontaler Überbreite (Scan) | 4 | 0 |
| Cookie-Sheet beim ersten Besuch (Handy) | verdeckt 50–83 % | erscheint nicht (kein Tracking konfiguriert) |

## 7. Offene technische Probleme

- Listing-Seiten und `/lieferung` werden je Anfrage gerendert (TTFB live 0,2–0,6 s); Umstellung auf Revalidierung offen, Nutzen begrenzt.
- Hero-Video (1,1 MB) lädt auch mobil – nach `load`, nicht bei „Daten sparen“/2G/3G. Kleinere Mobilfassung wäre sinnvoll (bräuchte neue Kodierung).
- Bestellspeicher im JSON-Store ist ein Dokument (Race); Postgres (`DATABASE_URL`) vor Go-live aktivieren.
- Newsletter ohne Double-Opt-in. Vor dem ersten Versand nachrüsten (Bestätigungsmail über Resend) – sonst ist die Einwilligung nach TKG/DSGVO schwer nachweisbar.
- Cormorant-Italic wird auf jeder Seite vorgeladen (P3).
- GitHub-Actions laufen noch auf Node 20 (`actions/checkout@v4` usw.).
- Lokaler Bildoptimierer kann hängen (2.8) – nur Test-/Selbsthosting-Thema.

## 8. Offene Geschäftsfragen (können nicht ohne Inhaber entschieden werden)

- ~~Marke/Domain~~ erledigt: Hauptdomain ist jetzt blumora.at (Zyklus 5). Österreichisches Register für „Blumora“ noch prüfen.
- **Impressum:** Gewerbebehörde, WKO-Mitgliedschaft, ggf. UID und Berufsbezeichnung nachtragen.
- (alt) **Marke/Domain:** „BLOOMERY“ ist als EU-Wortmarke eingetragen (u. a. Blumen, Online-Blumenhandel, Lieferung). Empfehlung: `blumora.at` in Netlify als Hauptdomain hinterlegen und `bloomery.at` nur weiterleiten oder aufgeben; vorher anwaltlich prüfen lassen (auch österreichisches Register für „Blumora“).
- Firmendaten, Impressum, AGB, Datenschutzerklärung, Widerrufsbelehrung – von einer Fachperson freigeben lassen.
- „inkl. MwSt.“ auf der Produktseite: Die Kalkulation rechnet ohne USt (Kleinunternehmer?).
- ~~Same-Day~~ erledigt: bis 18:30 Uhr laut Inhabern (Zyklus 13).
- Vase, Übertopf und Trauerschleifen auf den Fotos: im Preis enthalten?
- Gibt es das Postfach `kontakt@bloomery.at`? Telefonnummer und Instagram-Konto?
- Stripe, Datenbank, Mail, RiderX-Live-Zugang und Webhook bei Netlify eintragen; danach Bestellsperre aufheben.
- Apple Pay / Google Pay im Footer nur zeigen, wenn bei Stripe tatsächlich aktiviert.

## 9. Nächste konkrete Schritte

1. CI und Live-Deploy von Zyklus 3 prüfen.
2. Sobald die Inhaber Datenbank (`DATABASE_URL`), Resend (`RESEND_API_KEY`, `MAIL_FROM`, `MAIL_ADMIN`) und `AUTH_SECRET` bei Netlify eintragen: Kontaktformular, Erinnerung und Konto live gegenprüfen.
3. Mega-Menü (Spalten, Bilder), Footer-Abstand unter der mobilen Kaufleiste, Tablet-Layout der Produktseite.
4. Listing-Seiten cachen; mobile Fassung des Hero-Videos.
5. Newsletter-Double-Opt-in umsetzen, sobald Resend eingerichtet ist (vor dem ersten Versand).
6. Rechtstexte und Firmendaten einpflegen, sobald geliefert (Abschnitt 8).
- Sonntagslieferung (Wunsch der Inhaber): Wien liefert Mo–So. Same-Day-Bestellschluss Mo–Sa 18:30, sonntags 17:45 (neues Feld `sameDayCutoffSunday`, im Admin pflegbar). FAQ und AGB §(3)/(4) an Sonntag und Stundenfenster angepasst (Migration `2026-11-17-sunday-delivery`). Favicon `/favicon.ico` ergänzt.
- SEO-Landingpages Welle 1: 38 neue Seiten (Feste/Termine, Für wen, Firmenkunden, Lieferung & Preis) mit eigenem Text, passenden Produkten, FAQ und Block „Weitere Anlässe & Themen“; Migration `2026-11-17-landing-pages-wave1` (nur fehlende Slugs). Alte Texte (drei Zeitfenster, Mo–Sa, vier Größen, „persönliche Nachricht“) korrigiert. Sitemap jetzt 130 URLs.
- Bewertungen: Anfrage im Admin manuell senden (auch beim Status „Zugestellt“ als Häkchen), automatischer Versand per Netlify Scheduled Functions täglich ab 1 Tag nach Zustellung (braucht `CRON_SECRET` in Netlify). Bewertungen mit bis zu 3 Fotos (EXIF entfernt, max. 1600 px), Speicher Netlify Blobs (`/media/…`), Freigabe pro Foto im Admin, Anzeige als Vorschaubilder auf Produkt- und Startseite. Einwilligung Pflicht. Ursache der fehlenden Mail: Cron war nie eingeplant, Regel war 2 Tage.
- Datenschutz: Abschnitt 13 heißt jetzt „Bewertungen und Kundenfotos“ (Bewertungsanfrage per E-Mail, bis zu 3 Fotos, Entfernen von Standort-/Kameradaten, Veröffentlichung nur nach Freigabe und mit Einwilligung, Widerruf, Speicher). Abschnitt 16 nennt Netlify Blobs. Von den Inhabern freigegeben; Migration `2026-11-17-privacy-review-photos`.
- Wien-Fotos (Strauß in der Hand, Straßenbahn dahinter) als zweites Bild für die übrigen 11 Rosensträuße, nur wo die gezählte Rosenzahl im Bereich der Größe liegt (S 5–9, M 11–15, L 21–25): erste Runde 17 Fotos (alle S, Farbensinfonie/Rosalie/Königin M, Rot & Weiß/Farbensinfonie/Rosalie L). Liste in `ROSE_WIEN_PHOTOS`, Migration `2026-11-17-rose-wien-photos` (überschreibt kein im Admin gewähltes zweites Bild).
- Wien-Fotos Runde 2 (Freigabe bis 50 Credits): M/L per Umfärben gezählter Vorlagen (11/13/22/23 Rosen) erzeugt, jedes Bild mit Punkt-Overlay gezählt. 15 weitere Fotos passen; jetzt haben alle 11 Sträuße S, M und L (Rosenkuss M im dritten Versuch, Migration `2026-11-17-rose-wien-photos-3`). Migration `2026-11-17-rose-wien-photos-2`. Verbraucht: 48 Credits.
- Neues Startbild (Wunsch der Inhaber): Frau mit großem Strauß auf Wiener Kopfsteinpflaster, Straßenbahn dahinter (GPT Image 2.6, 4K, nur Foto – kein Video wegen schwacher Handys). Desktop 4:5, Handy 4:3, OG-Bild 1200×630. Weitere Entwürfe verwendet: Kurier-Übergabe an der Altbautür (Startseite „Handwerk“), Strauß im Fenster mit Stephansdom („Über uns“ → „Wie wir arbeiten“), Kaffeehaus-Strauß (Firmenkunden). Migration `2026-11-17-hero-wien-tram`. E2E 40/40.
- Blumen-Menü (Desktop, Hover) kompakter: Kollektionen zweispaltig, kleinere Schrift und Abstände, Bild max. 220 px hoch – Höhe von ca. 670 auf ca. 260 px.
- **Partner-Floristiken (dringend, Wunsch der Inhaber):** Aufträge gehen nicht mehr automatisch an Blumen Dody (`MAIL_FLORIST`). Neu: Admin → *Partner* (Name, E-Mails, Telefon, Adresse, aktiv; Blumen Dody angelegt, nutzt ersatzweise `MAIL_FLORIST`). In jeder bezahlten Bestellung Karte „Partner“: zuordnen & Auftrag senden, erneut senden, wechseln (alter Partner bekommt Storno „von anderer Floristik übernommen“), Storno von Hand. Status *Storniert* schickt dem beauftragten Partner automatisch „STORNO … bitte nicht binden“; schlägt das fehl, steht „bitte sofort telefonisch absagen“ im Admin. Bestellliste mit Spalte „Partner“ („Kein Partner“ rot), interne Bestellmail mit „NOCH KEINEM PARTNER ZUGEORDNET“. Vorher bezahlte Bestellungen gelten als an Blumen Dody gesendet (`AUTO_PARTNER_UNTIL`). Lokal durchgeklickt (zuordnen → wechseln → stornieren, Altbestellung stornieren); Unit 316+, E2E 40/40. Offen: RiderX-Abholadresse je Partner, Floristen-Budget je Partner.
- Partner-Bestätigung: Auftragsmail mit Button „Auftrag bestätigen“ (Seite `/partner-auftrag`, Token pro Mail, Bestätigung erst per Klick – Mail-Scanner bestätigen nichts). Admin zeigt „Bestätigt“ bzw. „Noch nicht – ggf. anrufen“, Liste „bestätigt/nicht bestätigt“, Team bekommt eine Mail. Bestelleingang-Mail enthält jetzt den Partner-Teil (Fertig-Zeit, Max. Budget gesamt und je Position mit Foto). Lokal durchgeklickt; Unit 319.
- Bewertung Emre Ünsal: Datum 17.11. → 16.11.2026 (Wunsch der Inhaber), Migration `2026-11-18-review-date-emre`.
- Partner-Erinnerungen: Cron `partner-reminders` (Netlify, alle 10 Min.). 30 offene Minuten (Öffnungszeiten je Partner, Dody 07:30–19:30, Migration `2026-11-18-partner-dody-hours`) nach Auftrag/letzter Erinnerung → Partner bekommt den Auftrag als „Erinnerung n“, Team eine Mail mit Telefonnummer; max. 2, danach „bitte anrufen“. Lokal getestet (Erinnerung 1, 2, Ende; keine Doppelmails).
- **Zahlungen 18.11. (Klarna/Apple Pay „nicht durchgekommen“):** Netlify- und Stripe-Logs: 5 Bestellversuche, nur PaymentIntents angelegt, nie ein Bezahlversuch. Live-Test (2 unbezahlte Testbestellungen): Zahlungsfeld ohne Klarna. **Korrektur:** Klarna ist laut Stripe-Dashboard aktiv (Domain registriert, Käufe 17.11. und 18.11. 00:49 erfolgreich); der Test lief von einer US-IP, und Stripe zeigt Klarna nur Käufer:innen aus unterstützten Ländern – der Test sagt also nichts über Klarna in Österreich. Warum die Kundin nicht bezahlt hat, ist offen: Es gab keinen einzigen Bezahlversuch bei Stripe. Behoben/abgesichert: Zahlungsarten nach Stripe-Konfiguration filtern (5-Min.-Cache), Apple Pay/Google Pay nur auf passenden Geräten, gleiche Bestellung bei „Zurück“ weiterverwenden, Browserfehler/Timeout (20 s) als Verlauf + Mail „Zahlung hängt“ melden, Hinweis an die Kundin. Offen: Testbestellungen stornieren; beim nächsten Fall zeigt die Mail „Zahlung hängt“ bzw. der Bestellverlauf den genauen Fehler.
- Bewertungsmail fragt „Wie hast du uns gefunden?“ (8 Antworten als Links, Antwort erst auf der Seite per Klick gespeichert, auch ohne Bewertung). Speicher `order.foundVia`, Anzeige in der Bestellung und Auswertung auf der Admin-Startseite. Lokal durchgeklickt (Link → vorausgewählt → gespeichert); Unit 338.
- Wunsch der Inhaber: Frage „Wie hast du uns gefunden?“ nicht in der Mail, sondern nur im Bewertungsformular (wird mit der Bewertung gesendet, reine Info fürs Team). Mail-Block, `?quelle=` und `/api/reviews/found-via` entfernt. Test-Mail „Bewertungsanfrage“ im Admin ergänzt.
- Admin → Floristen-Budget: Button „Liste herunterladen (Excel)“ – CSV mit Produkt, Größe, Verkaufspreis und Max. Budget je Größe und Extra (`/admin/floristen-budget/export`, nur mit Admin-Anmeldung; keine Budgets im Repo).
- KI-Futter: `/llms.txt` (Überblick, llmstxt.org-Format) und `/llms-full.txt` (ganzes Sortiment mit Größen/Preisen/Blumen/Pflege, Liefergebiete mit PLZ, Gebühren, Same-Day, Zeitfenster, Bezahlung, Anlässe, alle Themenseiten, FAQ, nur verifizierte Bewertungen, Kontakt). Live aus dem CMS, stündlich neu; keine Platzhalter, Partner- oder Budgetdaten. KI-Crawler (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot) sind erlaubt.
- **Mehrsprachigkeit Phase 1 (Infrastruktur, noch nichts sichtbar):** Shop-Routen unter `app/[locale]`, Proxy schreibt `/en/flowers` → `/en/blumen` um, deutsche URLs unverändert, `/de/...` → 308. 16 Sprachen vorbereitet, nur Deutsch live (`LIVE_LOCALES`). Sprachmenü und Browser-Sprachhinweis (erscheinen erst ab 2 Live-Sprachen), hreflang/Canonical pro Sprache, Sitemap mit Sprachversionen, Schriften für Latein-Erweitert/Kyrillisch/Arabisch. Doku `docs/I18N.md`. Unit 348, E2E 41/41.
- **Mehrsprachigkeit Phase 2:** alle festen Shop-Texte (ca. 1.450) aus dem Code in Wörterbücher `src/i18n/messages/de/*` (12 Bereiche) ausgelagert – Deutsch unverändert. Liefer-Check- und Bestell-Validierungsmeldungen der API kommen in der Sprache der Kundin (`locale`). Client-Komponenten bekommen nur die nötigen Bereiche (`src/i18n/scope.tsx`, Startseite +7,5 KB gzip statt +20 KB). Unit 352, E2E 41/41, alle Seiten ohne Konsolenfehler.
- **Mehrsprachigkeit Phase 3 (Zwischenstand, weiter nichts sichtbar):** UI-Texte in allen 15 Sprachen übersetzt; Inhalte (Produkte, Kategorien, Anlässe, FAQ, Seiten, Startseite) für en, tr, bks, uk, ru, pl, ro, hu. Übersetzungen werden von den Inhabern noch geprüft.
- **Mails in Kundensprache (Phase 5, Teil 1):** Bestellung, Erinnerung und Newsletter merken sich die Shop-Sprache (`locale`, fehlt = Deutsch). Kundenmails (Bestätigung, Status, Bewertungsanfrage, Erinnerungen, Newsletter-Bestätigung, Widerruf, Login-Link) nutzen Wörterbuch `mail`, Datums-/Preisformat und Links der Sprache, Produkt-/Größen-/Statusnamen aus den Inhaltsübersetzungen. Interne und Partner-Mails bleiben Deutsch. Deutsche Mails byte-gleich wie vorher (vorher/nachher verglichen). Unit 379, E2E 41/41.
- **Mehrsprachigkeit Phase 3–4 (noch nicht sichtbar):** Inhalte und Mails in allen 15 Sprachen. Eigene Such- und Anlassseiten pro Sprache (`content/landing-pages-<locale>.json`, 177 Seiten): je 6 Suchseiten (Blumen nach Wien schicken, aus dem Heimatland, Blumenladen, Same-Day, Rosen, Trauer) plus Feiertage/Bräuche der Kultur (z. B. Anneler Günü, Materice, Slava, 8 березня, Imieniny, Dragobete, Névnap, عيد الأم, Nowruz, Sant Jordi). Keine Gebührenbeträge, keine Supportsprachen, Sonderwünsche (ungerade Stiele, Schleife) nur „auf Wunsch“. Unit 401.
- **Tschetschenisch (ce) als 17. Sprache (Wunsch der Inhaber, noch nicht sichtbar):** UI, Mails, Inhalte und 9 eigene Seiten (Lieferung Wien, aus Tschetschenien/Russland, Blumenladen, Same-Day, Rosen, 8. März, Hochzeit/ловзар, Geburt, Ураза-/Курбан-байрам). Keine Trauerblumen-Seite (bei muslimischen Beerdigungen unüblich). Überschriften-Schrift um Kyrillisch-Erweitert ergänzt (Buchstabe Ӏ). Muss vor dem Freischalten muttersprachlich gegengelesen werden.
- Admin: Bestellungen zeigen die Shop-Sprache („auf Türkisch“ in der Liste, „Sprache: bestellt auf … – Kundenmails gehen in dieser Sprache raus“ im Detail). Deutsche Bestellungen ohne Hinweis. Unit 405, E2E 41/41.
- **Vorschau-Check aller Sprachen (lokal, alle 17 Sprachen eingeschaltet):** 525 Seiten (je 20 Shop-Seiten + alle Themenseiten) ohne HTTP- und Konsolenfehler, keine deutschen Reste außer Produkt-Eigennamen. Behoben: (1) React-Hydrationsfehler bei BKS/Tschetschenisch – Chrome kennt Bosnisch/Tschetschenisch nicht, Formatierung jetzt über Serbisch-Latein bzw. Russisch (gleiche Monatsnamen); (2) Persisch zeigte Lieferdaten im persischen Sonnenkalender – jetzt gregorianisch; (3) Arabisch/Persisch: Seite ~11.000 px breit (verstecktes Newsletter-Spamfeld bei −9999 px) – Feld wie bei den anderen Formularen ausgeblendet; (4) Kopfzeile lief bei 1024 px in tr/uk/bg/es/ce über den Rand – Menüabstände bei 1024–1279 px kleiner, lange Header-Buttons erst ab 1536 px; (5) Lieferseite: Same-Day-Bestellschluss in der jeweiligen Sprache. Unit 405, E2E 41/41.
- **Alle 17 Sprachen live (Freigabe der Inhaber 19.11.):** `LIVE_LOCALES = LOCALES` – Sprachmenü, Browser-Sprachhinweis, hreflang und Sitemap für en tr bks uk ru pl ro hu ar bg fa sk it fr es ce. Rechtstexte bleiben Deutsch (mit Hinweis). Übersetzungen werden von den Inhabern nachträglich gegengelesen. Build 1.989 Seiten, Unit 405, E2E 41/41.
- **Bewertungen übersetzt (Wunsch der Inhaber):** Kundenbewertungen erscheinen in jeder Sprache übersetzt, darunter „Übersetzt aus: Deutsch · Original anzeigen“ (aufklappbar mit dem Originaltext). Übersetzungen in `content/review-translations.json`, Schlüssel = Hash des Originaltexts – wird eine Bewertung geändert, erscheint wieder das Original mit „Originalsprache: Deutsch“. Neue Bewertungen merken sich die Sprache der Bestellung (`lang`); bis sie übersetzt sind, wird das Original mit Hinweis gezeigt. Beide aktuellen Bewertungen in 16 Sprachen übersetzt.
- **Flaggen im Sprachmenü (Wunsch der Inhaber):** SVG-Flaggen (country-flag-icons, MIT; keine Emoji – Windows zeigt sie nicht), Deutsch = Österreich, BKS = Bosnien/Kroatien/Serbien; Arabisch, Persisch, Tschetschenisch bewusst mit neutralem Sprach-Symbol (Entscheidung der Inhaber). Menü am Desktop zweispaltig; Flaggen werden erst beim Öffnen geladen (~14 KB). Unit 410, E2E 41/41.
- Polnisch (Wunsch der Inhaber): „Poczta kwiatowa“ überall ersetzt (auch Firmenname in Polen) – Themenseite heißt „Dostawa kwiatów Wiedeń“ (`/pl/dostawa-kwiatow-wieden`, alte Adresse leitet dauerhaft weiter), dazu Startseite/Über-uns/SEO-Texte. Live per Content-Migration `2026-11-19-pl-dostawa-kwiatow` (gegen den alten Stand getestet).
- **Outreach (Wunsch der Inhaber):** Admin → *Outreach* für persönliche Einzelmails an Betriebe (Partneranfragen an Floristiken, Angebote an Bestatter, Hotels, Büros, Lokale). Kontakte anlegen/importieren (CSV/TSV oder aus Excel einfügen, Spalten automatisch erkannt, Vorschau, Duplikate überspringen/aktualisieren), Status-Pipeline Neu → Angeschrieben → Geantwortet → Termin → Partner/Kunde → Kein Interesse mit Zählern und Filtern, Detailseite mit Notizen und Verlauf, CSV-Export. Vorlagen mit Mini-Formatierung, Platzhaltern ({Anrede} …), Live-Vorschau, Test-Mail „[TEST]“, Kopfbild, echten Anhängen (PDF/Bild, ≤ 20 MB) und Video als Vorschaubild mit Play-Knopf; 8 Startvorlagen (6 de, 2 en) nur mit belegten Fakten, Konditionen als Gesprächsangebot. Versand jetzt oder geplant, 30-Tage-Warnung, Tageslimit `OUTREACH_DAILY_LIMIT` (50), einmaliges Nachfassen nur bei Status „Angeschrieben“, Warteschlange per Netlify-Cron alle 10 Min. (`cron-outreach`) + Button. Öffnungs-/Klick-Tracking (ungefähr, Redirect nur auf gespeicherte Links), Abmeldelink mit HMAC-Token, `/e-mail-abmelden` (de/en, noindex) und List-Unsubscribe One-Click; Abgemeldete werden nie mehr angeschrieben. `sendMail` kann jetzt Anhänge und eigene Header (Resend + SMTP). Doku `docs/OUTREACH.md`. Lokal durchgeklickt (Vorlage, Kontakte, Import, Test-Mail, Versand mit Limit, Tracking, Abmeldung, Export); Unit 463.
- Bestellung → Partner (Wunsch der Inhaber): Feld „Hinweis an die Floristik“. Der Text steht in der Auftrags-Mail ganz oben in einem orange umrandeten Kasten, fett und groß („Wichtiger Hinweis von Blumora – bitte beachten“), der Betreff beginnt mit „WICHTIGER HINWEIS –“. Gilt auch für Erinnerungs-Mails; steht im Verlauf und in der Partner-Karte. Ändern: Text anpassen und Auftrag erneut senden. Unit 465, E2E 41/41.
- Tschetschenisch, Korrekturen eines Muttersprachlers (20.11.): Startseiten-Überschrift/Claim „Кхин а дукха тайп-тайпан зезагаш.“, Kollektionen „… щи тарунг хяжан хьаьжжина.“, Bewertung „ЧӀога хаза букет ду!“. Live per Content-Migration `2026-11-20-ce-proofreading-1`.
- **Individuelle Angebote (Wunsch der Inhaber, Anlass: Anfrage einer Touristin aus Taiwan – rosa Tulpen zum Burgtheater, 29.11., 14–16 Uhr):** Admin → *Angebote* (Gruppe Verkauf) mit Liste (Status-Chips Entwurf/Gesendet/Angesehen/Bezahlt/Abgelaufen/Storniert, Suche), Formular (freie Positionen mit Foto, optional Shop-Produkt mit eigenem Preis, Extras, freie Lieferung oder „nach Absprache“, Gebühr aus der PLZ vorgeschlagen und änderbar, Hinweis an die Floristik, Rechnungsadresse/UID, gültig bis, Live-Summe) und Detailseite (Senden/erneut senden, Link kopieren für WhatsApp, Test-Mail, Mail-Vorschau, Verlauf, Storno). Private Bezahlseite `/angebot/<token>` in allen 17 Sprachen (noindex), Zahlung über Mock/Stripe/PayPal wie im Checkout; daraus entsteht eine normale Bestellung (`createOrderFromOffer`, Beträge nur vom Server, nie doppelt bezahlbar, offene Stripe-Zahlung wird wiederverwendet bzw. abgebrochen). Bestellungen aus Angeboten bekommen nie automatisch Partner oder Kurier; Kundentexte nennen keinen Lieferanten. Doku `docs/OFFERS.md`. Unit 493, E2E-Spec `tests/e2e/offers.spec.ts`.
- Angebote, Fix (Meldung der Inhaber): Der Bezahl-Link aus einer Test-Mail führte bei einem noch nicht gesendeten Entwurf auf die 404-Seite. Jetzt zeigt er eine Vorschau mit Hinweis „Vorschau – noch nicht versendet“ (17 Sprachen) statt des Bezahlbereichs; bezahlen geht erst nach Senden/„Link kopieren“, `/api/offers/pay` lehnt Entwürfe weiter ab. Admin-Detail: „Vorschau ansehen“ auch für Entwürfe. Unit 493, E2E 43/43 (neuer Test für die Vorschau).
- Zahlung (Wunsch der Inhaber): Stripe-Zahlungsfeld (Checkout + Angebotsseite) ohne „Mehr“-Dropdown am Handy. Eigene wischbare Leiste mit allen Zahlarten des Intents (Karte, Klarna, EPS, Amazon Pay …, gewählte zuerst, Tastatur-Pfeile, Radio-Gruppe); darunter zeigt Stripe nur das Formular der gewählten Methode (deferred Elements, `allowedPaymentMethodTypes`, Bestätigung gegen den bestehenden Intent). Fallback auf die klassischen Stripe-Tabs, wenn der Intent nicht lesbar ist oder Stripe die Bestätigung als Integrationsfehler ablehnt. Geprüft: Stripe lädt mit dem Live-Browser-Schlüssel alle vier Methoden im deferred-Modus (ohne Intent/Zahlung), Leiste am iPhone-Viewport (wischt, keine Seitenbreite > 390 px) mit simuliertem Intent; der Bezahlschritt selbst konnte ohne Stripe-Testschlüssel nicht im Testmodus ausgeführt werden. Unit 497, E2E 43/43.
- Bewertungen mit Video (Wunsch der Inhaber): Zusätzlich zu Fotos ein kurzes Video pro Bewertung (max. 15 s, max. 60 MB, MP4/MOV/WebM). Der Browser prüft Länge/Format, erzeugt ein Vorschaubild per Canvas und lädt in Teilen à 4 MB hoch (Netlify-Grenze ~6 MB pro Anfrage); der Server prüft Größe, Teile und Magic Bytes, speichert jeden Teil einzeln (lokal, Netlify Blobs, S3) und liefert `/media/review-videos/…` mit HTTP-Range aus (Safari). Vor der Freigabe nur für Admins abspielbar; unter Eingereicht „Video zeigen“ wie bei Fotos, nicht freigegebene/verworfene Videos werden samt Teilen gelöscht. Anzeige auf Startseite und Produktseite (`<video controls playsinline preload="none">` mit Vorschaubild). Einwilligung nennt jetzt „Fotos und Videos“; Texte in 17 Sprachen. Doku `docs/UPLOADS.md` → „Kundenvideos aus Bewertungen“.
- Zahlung in einem Schritt + Express-Kauf (Wunsch der Inhaber): Kasse Schritt 5 und Angebotsseite legen die Bestellung an und bezahlen sie auf einem Bildschirm – eigene Zahlarten-Liste bleibt, das Stripe-Feld steht direkt unter der gewählten Zahlart (deferred Elements, Apple/Google Pay nur mit der eigenen Wallet, Schrift Manrope statt Serif). „Jetzt kaufen“: `elements.submit()` im Klick → `/api/orders` (Server rechnet) → Betragsprüfung → `confirmPayment`. Neuer Versuch nach Fehler/Abbruch nutzt dieselbe Bestellung und denselben Intent (auch nach Neuladen: `/api/orders/resume`). Zweiter Bildschirm und wischbare Leiste entfernt. Neu: Express-Kauf mit Apple Pay/Google Pay/Link auf Produktseite und im Warenkorb (Express Checkout Element; PLZ/Tag/Zeitfenster vorher wählen, Wallet-Adresse nur in Liefergebieten via `/api/express/quote`, Bestellung über `/api/express/order` mit denselben Regeln wie die Kasse). Texte in 17 Sprachen; Doku docs/PAYMENTS.md, docs/OFFERS.md.
- Impressum (Wunsch der Inhaber): Abschnitt „Webdesign & Umsetzung“ – „Webshop umgesetzt von Tetik Drwal Media GesbR“ mit Link auf tdm-agency.at, nach „Kontakt“. Live per Content-Migration `2026-11-20-imprint-webdesign-credit` (gegen den alten Stand getestet).
- Nicht erfolgreiche Bestellungen im Admin (Wunsch der Inhaber: „egal wie nicht erfolgreich“): „Jetzt kaufen“ legt die Bestellung jetzt immer an – parallel zu `elements.submit()` (Apple Pay bleibt synchron im Klick); scheitert submit (Kartenfelder leer, Wallet-Fenster zu), bleibt sie „Nicht bezahlt“ mit Verlaufsnotiz („Zahlung nicht abgeschlossen: …“, `/api/orders/payment-note`), ein neuer Klick nutzt dieselbe Bestellung. Neu „Abgebrochene Kasse“: Momentaufnahme ab Schritt 4/5 (Kontakt, Warenkorb, Adresse, Liefertag) bzw. beim Schließen des Express-Wallets (PLZ, ohne Kontaktdaten) über `/api/checkout/draft`, gelöscht bei Bestellung aus derselben Sitzung oder nach 30 Tagen; Admin → Bestellungen → Filter „Abgebrochene Kasse“. Neuer stündlicher Cron `/api/cron/stale-orders` (+ Admin-Button): unbezahlt nach 2 Std. → abgebrochen, Bestand frei, Stripe wird vorher gefragt. Datenschutzerklärung muss die Speicherung noch erwähnen (Inhaber). Doku docs/PAYMENTS.md, docs/DEPLOYMENT.md.
- Fix Express-Kauf (Meldung der Inhaber: „finde nix“): Die Express-Buttons blieben unsichtbar, weil Stripe die Layout-Option `overflow: "never"` mit `maxRows: 3` ablehnt (IntegrationError). Jetzt `maxRows: 0`; Block erscheint (lokal mit Live-Browser-Schlüssel geprüft, ohne Zahlung). Stripe-UI-E2E prüft jetzt zusätzlich, dass Stripe keine Fehler wirft.
- Express-Kauf (Wunsch der Inhaber): nicht mehr auf der Produktseite, sondern im Warenkorb direkt unter „Sicher zur Kasse“ – kompakt: Trenner „oder“ + Wallet-Buttons; PLZ/Liefertag/Zeitfenster nur, wenn sie am Warenkorb-Artikel fehlen. Neuer Text `pay.express.or` in 17 Sprachen.
- Kundenvideo im Admin hochladen (Wunsch der Inhaber, z. B. Clip per WhatsApp): Bewertung bearbeiten → „Video hochladen“/Drag & Drop mit Vorschau, Fortschritt und „Video entfernen“; gleiche Pipeline wie bei Kund:innen (Probe im Browser, ≤ 15 s, 4-MB-Teile, Magic Bytes) über die neue Admin-Route `/api/admin/reviews/video` (Admin-Sitzung in jedem Schritt, sofort freigegeben); füllt Pfad, Vorschaubild, Länge, Größe und Alternativtext. Doku docs/UPLOADS.md.
- Bewertungen (Wunsch der Inhaber): Im Admin-Bewertungsformular Feld „Originalsprache“ (17 Sprachen) und Abschnitt „Übersetzungen“ (je Sprache, optional). Seite in der Originalsprache zeigt den Originaltext ohne Hinweis; andere Sprachseiten zeigen die Übersetzung mit „Übersetzt aus: … · Original anzeigen“, ohne Übersetzung den Originaltext mit „Originalsprache: …“. Admin-Übersetzungen haben Vorrang vor dem Dokument `review-translations`.
- Fix Zahlungs-Logos (Meldung der Inhaber): Apple Pay war weiß auf weiß (Footer und Kasse Schritt 5), Klarna ohne Markenfarbe – die Standard-Klasse bg-white überschrieb bg-black/rosa, weil `cn` Klassen nur verbindet. Logos mit eigenem Hintergrund nutzen jetzt eine Basis ohne bg.
- HOTFIX Zahlung (Meldung „Zahlung hängt bei BQ-JG4EAL“, Google Pay): Stripe lehnt die Bestätigung von Elements mit `allowedPaymentMethodTypes` gegen unsere PaymentIntents (automatic_payment_methods) ab: „Payment details were collected through Stripe Elements using allowed_payment_method_types cannot be confirmed through the API configured with automatic payment methods or payment_method_types“. Inline-Zahlungsfeld (Kasse Schritt 5, Angebotsseite) jetzt ohne allowedPaymentMethodTypes (dynamische Zahlarten wie in Stripes Anleitung), gewählte Methode per paymentMethodOrder vorne; die anderen Stripe-Methoden erscheinen als Reiter. Express-Kauf war nicht betroffen (keine Einschränkung).
- Admin → Bestellungen (Wunsch der Inhaber): Export mit allen Daten – „Export Bestellungen (CSV)“ (eine Zeile pro Bestellung: Status, Zahlung inkl. Anbieter/ID, Besteller, Empfänger, Lieferung, Positionen, Kartentexte, Summen, Gutschein, Einkauf Floristik, Partner, Kurier, Gefunden über, Angebot, Rechnungsadresse, interne Notiz, Verlauf), „Positionen (CSV)“ (eine Zeile pro Strauß) und „Alles (JSON)“. Übernimmt Filter und Suche der Liste; Excel-Format (Semikolon, UTF-8 BOM, Dezimalkomma, Wiener Zeit); Tracking- und Bestätigungs-Token werden nie exportiert; Formel-Schutz. Route `/admin/bestellungen/export` (nur Admin). Unit 590, E2E 53.
- Partner-Portal Stufe 1 (von den Inhabern freigegeben): `/partner` für Partner-Floristiken (nur Deutsch, noindex, außerhalb der Sprach-Routen) – Login per Magic Link an freigeschaltete Adressen (eigene Sitzung `bl_partner`, 90 Tage, neutrale Antwort ohne Enumeration, Rate-Limits), Übersicht „Offen“, anstehende Aufträge mit „Bestätigen“ (gleiche Wirkung wie der Link im Auftrag), erledigte Aufträge je Monat mit bezahlt/offen (FIFO). Admin → Partner-Abrechnung: Portal-E-Mails, „Abrechnung ab“, Zahlungen/Korrekturen, Aufträge ohne Partner nachträglich zuordnen (ohne Mail/Kurier), CSV je Monat. Auftragsmail verlinkt aufs Portal. Abrechnungsregeln rein & getestet (`src/lib/partner-ledger.ts`). Doku docs/PARTNER-PORTAL.md.
- HOTFIX Apple Pay in der Kasse (BQ-JEQ7AM, Kundin konnte nicht zahlen): POST /api/orders lief parallel zu elements.submit(); Safari brach die Anfrage beim Öffnen des Apple-Pay-Fensters ab (Netlify-Log: 499 nach 0,4 s). Die Bestellung entstand serverseitig, die Seite bekam keine Antwort, zeigte „Verbindungsfehler“ und bestätigte die Zahlung nie (Stripe: Unvollständig ohne Versuch). Jetzt Stripes dokumentierte Reihenfolge: erst submit() abwarten, dann Bestellung anlegen (bei abgebrochener Verbindung einmal wiederholen), dann confirmPayment. Angebotsseite machte es bereits so.
- Express-Kauf entfernt (Entscheidung der Inhaber): Warenkorb-Fenster und Warenkorbseite zeigen nur noch „Sicher zur Kasse“; Express-Komponenten, /api/express/* und lib/express entfernt. Apple Pay/Google Pay bleiben in der Kasse (Schritt 5). Begründung in docs/PAYMENTS.md.
- WhatsApp Business & Social Links (Wunsch der Inhaber, kein Trustpilot): Einstellungen `brand.social.whatsapp/instagram/x/linkedin` + `whatsappSupport247` (Admin „WhatsApp & Social Media“, Content-Migration nur für fehlende Werte). Schwebender WhatsApp-Button im Shop (nicht in der Kasse/Zahlungsrückkehr, weicht Warenkorb, Suche, Menü, Cookie-Hinweis und der mobilen „In den Warenkorb“-Leiste aus, RTL links), WhatsApp in Hero-Vertrauenszeile, Kontakt, FAQ, Bestellstatus, Bestellbestätigung, Kasse; Footer-Icons Instagram/X/LinkedIn/WhatsApp; „Folge uns auf Instagram“ auf Startseite und Über uns; `sameAs` im JSON-LD. Alle Texte in 17 Sprachen; 24/7 nur per Schalter. Doku docs/ADMIN.md.
- Seite „Anfrage“ (Wunsch der Inhaber): Sonderwünsche und Lieferfragen (Uhrzeit, Ort, bestimmter Strauß, größere Bestellung) in allen 17 Sprachen (`/anfrage`, `/en/enquiry` …, Sitemap mit hreflang), optionales Foto (wie Bewertungsfotos, privat nur für Admins), Bestätigungsmail in der Sprache der Kund:in (verspricht nur eine Antwort), Team-Mail mit Foto. Admin → Anfragen: Anfragen + Kontaktnachrichten in einer Liste, Status/Notiz, E-Mail/Telefon/WhatsApp, „Angebot erstellen“ füllt das Angebotsformular vor und verknüpft beides. Mobiles Menü: „Anfrage stellen“. Doku docs/INQUIRIES.md.

## 2026-11-23 – Links zur Anfrage-Seite
- Footer (Service-Spalte), Kontaktseite (Kachel unter den Kontaktdaten), FAQ (Abschluss-Box) und Produktseite (Abschnitt „Lieferung“, mit `?produkt=<slug>` vorausgewählt) verlinken auf /anfrage.
- Nutzt die vorhandenen Texte „Anfrage stellen“ / „Uhrzeit, Ort, Wunschstrauß“ – in allen Sprachen bereits übersetzt.
- E2E: `custom-request.spec.ts` prüft alle vier Links (de + en). Volle Suite: 623 Unit, 71 E2E grün.

## 2026-11-23 – PayPal über Stripe
- PayPal ist im Stripe-Konto aktiviert. `providerForMethod("paypal")`: direkte PayPal-App, wenn `PAYPAL_*` gesetzt ist, sonst Stripe, sonst ausgeblendet.
- Kasse: PayPal öffnet unter dem Eintrag das Stripe Payment Element mit PayPal-Tab (Hinweis „Nach ‚Jetzt kaufen‘ bestätigst du die Zahlung bei PayPal“). Fortsetzen einer abgebrochenen Zahlung (`/api/orders/resume`) erlaubt PayPal.
- Sichtbar erst, wenn PayPal im Admin → Zahlungsarten eingeschaltet wird.
- Tests: Unit (Routing, Elements-Konfiguration), E2E `stripe-inline` mit echtem Stripe-Formular im Deferred-Modus (kein PaymentIntent, keine Zahlung) – PayPal-Tab sichtbar. Echte PayPal-Zahlung + Erstattung macht das Team.

## 2026-11-23 – Telefonfelder mit Ländervorwahl
- Neues `PhoneInput` (`src/components/ui/input.tsx`) + `src/lib/phone.ts`: Vorwahl-Auswahl (Standard Österreich +43, 47 Länder, Ländernamen in der Shop-Sprache via `Intl.DisplayNames`), Nummernfeld daneben. Gespeichert wird ein String „+43 660 1234567“ (führende 0 entfällt). Eingefügte „+49 …“/„0049 …“ schalten die Vorwahl um.
- Eingesetzt in Kasse (Besteller + Empfänger), Anfrage, Firmenkunden, Kundenkonto. Neuer i18n-Key `ui.phoneCountry` in allen Sprachen.
- Tests: `tests/unit/phone.test.ts`, `tests/e2e/phone-input.spec.ts`; Anfrage-/Abbruch-Tests erwarten jetzt „+43 664 …“. Volle Suite: 628 Unit, 72 E2E grün.

## 2026-11-24 – Texte: ganz Wien, Same Day, Express, neue Telefonnummer
- Neue Nummer +43 670 2023515 (24/7 Telefon + WhatsApp) statt +43 660 6795870: Settings (Footer, Kontakt, Mails, JSON-LD) und Impressum/Datenschutz/AGB/Widerruf. Migration `2026-11-24-phone-0670`.
- Alle 17 Sprachen (Migration `2026-11-24-vienna-same-day-express`, Texte in `src/lib/content-updates-vienna-express.ts`): SEO-Beschreibung mit „ganz Wien / alle 23 Bezirke / Same Day bis 18:30 (So 17:45) / Express 1–2 h ohne Aufpreis“, Ankündigungsleiste (4 Meldungen), Vorteil „Grußkarten – kommen bald“ → „Express in 1–2 Stunden“, Vorteil Lieferung „In ganz Wien – alle 23 Bezirke“, Hero-Eyebrow „Blumenversand in ganz Wien“, neue FAQ „Gibt es eine Express-Lieferung?“. Werte werden nur ersetzt, solange sie noch dem alten Text entsprechen (Admin-Änderungen bleiben).
- Kasse: das früheste freie Zeitfenster von heute trägt das Abzeichen „Express“, darunter „Express-Lieferung in 1–2 Stunden – ohne Aufpreis.“ (i18n `checkout.delivery.express/expressHint`, alle Sprachen).
- Ankündigungsleiste: auf schmalen Handys bis zu zwei Zeilen statt Abschneiden; alle Meldungen aller Sprachen bei 360 px geprüft.
- Tests: Unit (Migration inkl. Admin-Änderungen, alte → neue Dateien geprüft), E2E `express-window.spec.ts` (Tagesdaten abgefangen, unabhängig von der Uhrzeit). Volle Suite: 630 Unit, 73 E2E grün.

## 2026-11-24 – 8 neue Sprachen live: Albanisch, Schwedisch, Norwegisch, Dänisch, Finnisch, Niederländisch, Tschechisch, Slowenisch
- `sq sv no da fi nl cs sl` mit Flaggen (AL SE NO DK FI NL CZ SI) im Sprachmenü, übersetzten URL-Segmenten, hreflang, Sitemap, Sprachhinweis, Stripe-Locale (Albanisch → auto, Norwegisch → nb).
- Je Sprache übersetzt (Agents, aus dem Deutschen): alle 16 UI-Namespaces inkl. Mails (1761 Schlüssel, vollständig per Test), alle Inhalte (`content/i18n-<l>.json`, 1249 Texte) und 6 eigene Themenseiten (`content/landing-pages-<l>.json`: Blumen nach Wien, aus dem Heimatland, Florist Wien, heute/Express, Rosen, Trauerfloristik).
- Albanisch: Chrome hat keine albanischen Intl-Daten → Datum, Preis und Ländernamen im Telefonfeld werden von Hand formatiert (identisch zu CLDR/Node, `tests/unit/format-sq.test.ts`). Telefonfeld nutzt jetzt die Intl-Locale statt des Shop-Codes (bks/ce).
- Geprüft: Crawl aller 432 Seiten der neuen Sprachen (Status 200, keine JS-/Hydration-Fehler, kein Überlauf bei 390 px); 657 Unit-Tests, 73 E2E grün.

## 2026-11-24 – Love Deluxe: 5. Größe
- Text sagte „in fünf Größen“, es gab nur S/M/L/XL. Neu XXL für 175,90 € (gleiche Preisstufe wie die Rosensträuße), Migration `2026-11-24-love-deluxe-xxl` (nur wenn noch keine XXL-Größe existiert). Floristen-Budget für XXL im Admin nachtragen. Kein eigenes Größenfoto.

## 2026-11-24 – Neue Liefergebühren in allen Texten
- Owners haben die Zonen im Admin geändert: gratis 1040–1080 und 1140–1160, Zone 2 4,90 €, Zone 3 7,90 €, Umland (NÖ) aktiv mit 20 €. Kasse und Lieferseiten-Tabelle lesen das direkt aus der DB.
- Feste Texte nachgezogen (Migration `2026-11-24-delivery-fees-490-790`): FAQ „Wohin liefert ihr?“, Lieferseite, deutsche Themenseiten (u. a. „Gratis Blumenlieferung“ mit den 8 Gratis-Bezirken) und die Übersetzungen in allen 24 Sprachen (3,99/7,99 → 4,90/7,90 in jedem Zahlenformat). `content/delivery-zones.json` an die Admin-Werte angeglichen (nur Seed).

## 2026-11-24 – Neue Firmenadresse
- Bachgasse 22/11, 1160 Wien statt Am Langen Felde 51/18, 1220 Wien: Impressum, Datenschutz, AGB, Widerrufsbelehrung + Formular und `settings.brand.address` (Kontaktseite, JSON-LD). Migration `2026-11-24-address-bachgasse`.

## 2026-11-24 – Impressum vervollständigt
- Aus GISA-Auszug und UID-Bescheid: Einzelunternehmen, UID ATU78696902, GISA-Zahl 35336518, Gewerbewortlaut „Handelsgewerbe mit Ausnahme der reglementierten Handelsgewerbe“ (freies Gewerbe), Gewerbebehörde Magistrat der Stadt Wien, Kammer WK Wien, Unternehmensgegenstand, Blattlinie (§ 25 MedienG). Kein Geburtsdatum, keine Steuernummer. Migration `2026-11-24-imprint-company-data` (nur wenn der Betreiber-Abschnitt unverändert ist).

## 2026-11-24 – Analytics-Events (Umami) + serverseitiger Umsatz
- Event-Katalog in `src/components/analytics/track.ts` (Produkte/Warenkorb, Checkout/Zahlung, Marketing/Sprachen, Lieferung), verdrahtet in PDP, Warenkorb, Suche, Filtern, Sprachwahl, Formularen, Geschenkfinder, Erinnerung, PLZ-Prüfung, Checkout; WhatsApp-/Bewertungs-Klicks per Klick-Delegation. Keine personenbezogenen Daten in Props.
- `track()` hält Events zurück, bis die gespeicherte Zustimmung gelesen ist (vorher ging z. B. `view_item` beim Direktaufruf verloren).
- Kanal-Zuordnung (`src/lib/attribution.ts`, `visit.ts`): Kanal je Besuch, mit Zustimmung Besuchs-ID als Umami-`id`; Bestellung speichert `order.analytics`. `purchase`/`refund`/`order_delivered`/`order_delayed`/`order_cancelled` serverseitig (`src/lib/analytics-server.ts`), genau einmal per atomarem `claimOnce` (neu: `createIfAbsent` im Store). Express-Wahl als `order.delivery.express`.
- Nicht gebaut (Feature fehlt): `complaint_submitted`, `reorder_started`.
- Tests: Unit (Attribution, Checkout-Helfer, Server-Events inkl. genau-einmal, Event-Props), E2E `tracking.spec.ts` (Events + Kanal/Besuchs-ID in der Bestellung, nichts ohne Zustimmung). 681 Unit, 75 E2E grün.

## 2026-11-24 – Admin → Analytics: sechs Dashboards
- Neue Seite `/admin/analytics` (Navigation unter „Bestellungen“): CEO, Marketing & Attribution, Checkout & Conversion, Internationalisierung, Produktperformance, Lieferungen & Operations; Zeitraum 7/30/90 Tage oder gesamt. Details in `docs/ANALYTICS.md` → „Dashboards“.
- Rechnet mit den eigenen Daten (Bestellungen, Kanal je Bestellung, abgebrochene Kassen, Floristen-Budget); Testzahlungen ausgeschlossen. Umami-Zahlen (Besucher, Trichter, Referrer, Sprachen) erscheinen zusätzlich, sobald `UMAMI_API_KEY` gesetzt ist.
- Kennzahlen pro Bestellung in `src/lib/order-metrics.ts` gebündelt (auch von den Server-Events genutzt).

## 2026-11-25 – Angebote: „Extern bezahlt“
- Angebot wurde über einen direkten Stripe-Zahlungslink bezahlt, im Admin gab es keine Möglichkeit, es als bezahlt zu markieren. Neu im Angebot: „Extern bezahlt – als bezahlt markieren“ (Zahlart, Zahlungs-ID, Notiz) → Bestellung wie bei Online-Zahlung, Zahlung „manual“, Mails, Angebot „Bezahlt“. Details in `docs/OFFERS.md`.
- Bestellaufbau aus dem Angebot in `addOfferOrder` gebündelt (Online-Zahlung und extern bezahlt nutzen denselben Code).
- Tests: Unit `offer-orders.test.ts` (3 neue Fälle), E2E `offers.spec.ts` „Extern bezahlt“. 690 Unit, 77 E2E grün.

## 2026-11-25 – Partner-Budget immer sichtbar
- Bestellung: pro Strauß „Partner-Budget“ (rot „nicht hinterlegt“, wenn es fehlt), Summe + „Bleibt (Ware − Budget)“ unter Gesamt, neue Karte „Partner-Budget“ zum Eintragen/Ändern pro Strauß und Extra (Vorschlag aus der Budget-Liste). Bestellliste: Spalte „Budget“ („fehlt“ rot).
- Anlass: individuelles Angebot – Budget war in der Bestellung nicht zu sehen. Tests: E2E `offers.spec.ts` (fehlendes Budget anzeigen, eintragen, Liste). 690 Unit, 77 E2E grün.

## 2026-11-28 – Export für Partner-Rechnungen
- Partner-Abrechnung: neuer Export-Block oben (Partner oder alle, Liefermonat oder alles, „nur offene“) → Excel-CSV mit Summe je Partner und Gesamt, ohne Kundendaten. Pro Partner zusätzlich „Alle offenen“ und „Gesamt“. `partnerCsv` in `src/lib/partner-ledger.ts`.
- Tests: Unit (mehrere Partner, nur offene), E2E `partner-portal.spec.ts` (Download). 691 Unit, 78 E2E grün (ein Mobile-Menü-Test war im Gesamtlauf langsam, einzeln grün).
- Danach auf Wunsch PDF statt Excel: „Abrechnung als PDF“ (Bestellnummer, Liefertag, Status, Budget netto, Summe; ein Abschnitt je Partner, Seitenumbruch bei vielen Aufträgen). Excel bleibt als kleiner Link. Neue Abhängigkeit `pdf-lib`. Tests: Unit `partner-pdf.test.ts`, E2E Download. 693 Unit, 78 E2E grün.

- PDF zusätzlich mit Bestelldatum und Akzeptiert-Datum (Partner-Bestätigung, Wiener Zeit; Altbestand „vor Portal-Start“).

## 2026-11-28 – Admin: Lieferungen übersichtlicher
- Navigation, Gruppe „Bestellungen“: Heute liefern, Morgen, Kommende, Ohne Partner, Nicht bestätigt, Alle Bestellungen – mit Zählern (Heute/Morgen gelb, Ohne Partner/Nicht bestätigt rot). Aktive Einträge berücksichtigen die Query (`?ansicht=`).
- `/admin/lieferungen` (+ `?tag=morgen`): bezahlte Lieferungen eines Tages als Karten nach Zeitfenster – Adresse → Google Maps, Telefon → Anruf, Strauß/Extras/Grußtext, Partner-Status, Knöpfe „Unterwegs“/„Zugestellt“ (gleiche Aktion wie „Status ändern“, Kundenmail inklusive). Erledigte unten.
- Bestellungen: Tabs Aktuell (Standard: ab heute + Überfällige 7 Tage, nach Liefertag) · Heute · Morgen · Kommende · Ohne Partner · Nicht bestätigt · Nicht bezahlt · Alle · Abgebrochene Kasse; Liefertag als erste Spalte mit „Heute/Morgen/in 3 Tagen“; Handy: Karten statt Tabelle, nach Tag gruppiert; Export & „Unbezahlte bereinigen“ unter „Mehr …“; Suche einklappbar. Alte Links (`?status=…`, `?q=`) funktionieren weiter.
- Übersicht: Kacheln Heute liefern · Ohne Partner · Nicht bestätigt.
- Logik rein in `src/lib/order-views.ts` (Unit-Test), E2E `admin-deliveries.spec.ts`. 697 Unit, 79 E2E grün.

## 2026-11-30 – „Heute lieferbar“ / „Morgen lieferbar“ auf jedem Strauß
- Bisher nur auf der Startseite und mit Filter „Heute“. Jetzt auf jeder Produktkarte (Shop, Kategorien, Themenseiten, Suche, Empfehlungen, Favoriten, Geschenkfinder): bis zum Same-Day-Bestellschluss „Heute lieferbar“, danach „Morgen lieferbar“ (wenn morgen geliefert wird), sonst nichts. Sperrtage, Sonntags-Bestellschluss und „Same Day aus“ werden berücksichtigt; nicht Same-Day-fähige Sträuße nur „Morgen“.
- Entschieden im Browser aus einem 14-Tage-Plan vom Server (`src/lib/delivery-badge.ts`, Provider in `SiteShell`), weil Listen gecacht/statisch sind – kein veraltetes Versprechen nach 18:30. Neuer Text `shop.card.nextDay` in allen 25 Sprachen.
- Tests: Unit `delivery-badge.test.ts`, E2E `delivery-badge.spec.ts` (Browser-Uhr 9/13/15 Uhr). 702 Unit, 80 E2E grün.

## 2026-11-30 – Partner L'Art: 17 Sträuße „auf Bestellung“
- 17 Sträuße aus dem Shop des Partners, Fotos mit Higgsfield (Seedream 5.5) auf den Blumora-Stil gebracht – Strauß unverändert, nur Hintergrund (Wiener Altbau, Glasvase, Holzkommode); 28,5 Credits inkl. Tests. Preise Partnerpreis +20 %, auf ,90 aufgerundet.
- Neue Produktart `requestOnly`: eigene Kategorie „Auf Bestellung“, Abzeichen „Auf Anfrage“, Produktseite mit „Anfrage senden“ statt Warenkorb, Startseiten-Block, nie in normalen Listen, API lehnt Kauf ab. Texte in allen 25 Sprachen (Übersetzung per Agents, Struktur geprüft). Details: `docs/INQUIRIES.md`.
- Migration `2026-11-30-request-only-bouquets` mit neuem `fromRepo`-Mechanismus (fehlende Produkte/Kategorie/Übersetzungen aus dem Repo). Partner-Budgets: JSON zum Import im Admin → Floristen-Budget (nicht im Repo).
- Tests: Unit `request-only.test.ts`, E2E `request-only.spec.ts`. 708 Unit, 82 E2E grün.

- Danach (Owners): auch in „Alle Blumen“ (hinter den sofort bestellbaren, mit „Auf Anfrage“), nicht in Regel-Kategorien. Texte ohne Partner-Floristik: „Diese Sträuße haben wir nicht täglich im Sortiment …“ (Startseite + Kategorie, alle Sprachen; Migration `2026-11-30-request-only-no-partner`).
- Danach (Owners): keine Lieferzeit „2–3 Tage“ mehr (Startseite, Kategorie, Schritt 4; Migration `2026-11-30-request-only-no-delivery-time`). Auch in passenden Kollektionen (Rosen, Pastell, Bunt …). Reihenfolge in allen Listen: sofort bestellbare Sträuße → auf Bestellung → Topfpflanzen → Trauerfloristik (`listGroup`).

## 2026-11-30 – Teilerstattungen
- Eine Teilerstattung in Stripe (z. B. 15 € Kulanz) markierte bisher die ganze Bestellung als „Erstattet“ (+ Analytics-Refund über den vollen Betrag). Jetzt: Bestellung bleibt „Bezahlt“, `payment.refundedAmount` + Verlaufseintrag (einmal pro Betrag), Admin zeigt „Teilerstattung X €“, Analytics-Umsatz zieht den Betrag ab. Volle Erstattung wie bisher. Test in `offer-orders.test.ts`.

## 2026-12-01 – Weihnachtskränze mit Aktionspreis
- Drei Kränze des Partners ohne Kerzen (Weinrot, Gold-Rot, Rot) als eigene Produkte in „Adventskränze“. Fotos mit Higgsfield (Seedream 5.5): Hand und Geschäftsboden entfernt, Kranz unverändert auf Holztisch im Wiener Altbau; 4,5 Credits. Partner-Budget als JSON zum Import im Admin → Floristen-Budget (nicht im Repo).
- Preis 35 € mit Streichpreis 49,99 € auf Wunsch der Owners, nur bis 31.12.2026. Hinweis an die Owners: Ein Streichpreis, der in den letzten 30 Tagen nie verlangt wurde, ist nach Preisauszeichnungsgesetz (§ 9a PrAG) bzw. UWG angreifbar – Entscheidung und Risiko liegen bei ihnen.
- Neu `ProductSize.saleEndsOn` (Admin-Feld „Aktion bis“): danach zeigt der Shop den Streichpreis nicht mehr (`src/lib/sale.ts`). Karte mit Abzeichen „Aktion“ und durchgestrichenem Preis, Produktseite ebenso. Streichpreis-Feld im Admin jetzt auf Cent genau.
- Startseite: Band „Adventsaktion – Weihnachtskränze um 35 € statt 49,99 € – nur bis 31. Dezember“ direkt unter dem Header, Werte aus den Produkten, verschwindet nach dem letzten Aktionstag von selbst. Texte in allen 25 Sprachen.
- Migration `2026-12-01-christmas-wreaths` (Produkte + Übersetzungen per `fromRepo`).
- Tests: Unit `sale.test.ts`, E2E `sale.spec.ts`.
- Danach: „Sträuße ab …“ im Hero zählt nur noch Sträuße (keine Kränze, Pflanzen, Trauerstücke, Anfrage-Sträuße) – seit den Kränzen stand dort fälschlich „ab € 35,00“.

## 2026-12-01 – Partner-Abrechnung: Haken „bezahlt“
- Wunsch Tuni: Kästchen vor jedem geschuldeten Auftrag. Haken = Zahlung genau über den Auftragsbetrag (`PartnerLedgerEntry.orderId`, Betrag aus dem Ledger am Server, Notiz „Bestellung …“), Haken weg = Zahlung gelöscht. Zahlungen ohne Auftrag begleichen wie bisher die ältesten offenen (FIFO); so beglichene Aufträge zeigen einen gesperrten Haken. Partner-Portal, PDF und Excel nutzen dieselbe Logik.
- Tests: Unit `partner-ledger.test.ts`, E2E `partner-portal.spec.ts`. 717 Unit, 84 E2E grün.

## 2026-12-01 – Lieferkosten pro Bestellung
- Neues Feld `order.deliveryCost` (Admin → Bestellung → Karte „Lieferkosten“): was die Lieferung uns gekostet hat (z. B. RiderX), von Hand. In der Bestellung „Lieferkosten (uns)“ und „Bleibt = Gesamt − Budget − Lieferkosten (− Erstattung)“.
- Analytics-Rohertrag zieht jetzt Lieferkosten und Teilerstattungen ab (Teilerstattungen fehlten bisher dort). Hinweis „n ohne Lieferkosten“.
- Tests: Unit `analytics-dashboard.test.ts`, E2E `offers.spec.ts`. 718 Unit, 83 E2E grün (+ „Mobiles Menü“ nur unter Last rot, allein grün – bekannt).

## 2026-12-02 – Partner-Rabatt auf das Budget (nur Anzeige)
- Neues Partner-Feld „Rabatt auf Partner-Budget (%)“ (Admin → Partner). In der Bestellung unter „Partner-Budget gesamt“ die Zeile „Nach Rabatt x %“, und „Bleibt“ rechnet mit dem rabattierten Betrag. Auftrag an den Partner, Mails, Partner-Portal und Abrechnung bleiben unverändert. Wert steht nur in der Datenbank, nicht im Repo (Test-Fixture nutzt 10 %).
- Tests: Unit `analytics-dashboard.test.ts` (`discountedBudget`), E2E `partner-portal.spec.ts`. 719 Unit, 85 E2E grün.
- Danach: Vorschau direkt unter dem Partner-Dropdown („Partner-Budget“, „Nach Rabatt x %“, „Bleibt“), sobald ein Partner mit Rabatt ausgewählt ist – schon vor „Zuordnen & Auftrag senden“.

## 2026-12-02 – Partner-Portal als Admin ansehen
- Knopf „Portal ansehen“ in Admin → Partner-Abrechnung → Partner: `/admin/partner-abrechnung/[id]/portal` zeigt das Portal genau wie beim Partner (Offen, Anstehend, Erledigt), nur lesen – statt „Bestätigen“ steht „Noch nicht bestätigt“. Portal-Ansicht dafür nach `src/app/partner/dashboard.tsx` ausgelagert.
- Tests: E2E `partner-portal.spec.ts`. 719 Unit, 86 E2E grün.

## 2026-12-03 – Impressum: Webdesign-Hinweis ganz oben
- „Webdesign & Umsetzung – Webshop umgesetzt von Tetik Drwal Media GesbR“ ist jetzt der erste Abschnitt im Impressum (Repo + Migration `2026-12-03-imprint-credit-top`). 720 Unit, 85 E2E grün (Video-Upload-Test nur unter Last rot, allein grün).

## 2026-12-03 – Google Ads: Kauf-Conversion
- Google-Ads-Tag (AW-18612114547) lädt nur nach Einwilligung „Marketing“ (Basis-Consent-Mode), ohne Remarketing (`ad_personalization` denied). Kauf wird auf der Bestellseite nach dem Bezahlen gemeldet: nur bezahlt, nie Testzahlung, einmal pro Bestellung mit Wert und Bestellnummer (`src/components/analytics/google-ads.ts`, `AdsPurchase`). Env `NEXT_PUBLIC_GOOGLE_ADS_ID`, `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL` bei Netlify gesetzt.
- Datenschutzerklärung Abschnitt 15 um Google Ads ergänzt (Migration `2026-12-03-privacy-google-ads`), `CONSENT_VERSION` 3 – bisherige Besucher werden neu gefragt.
- Tests: Unit `google-ads.test.ts`, lokal im Browser geprüft (vor Zustimmung keine Anfrage an Google). 722 Unit, 86 E2E grün.

## 2026-12-05 – SEO Technik: Sitemap, Crawlbarkeit, Weiterleitungen, Regressionstests
- **Sitemap aufgeteilt und vollständig:** `/sitemap.xml` ist jetzt ein Sitemap-Index, Kind-Sitemaps je Sprache und Typ unter `/sitemaps/{sprache}-{core|products|landing}.xml` (reiner Builder `src/lib/sitemap-entries.ts`, Daten über `cms.ts`). Neu enthalten: die 234 fremdsprachigen Themenseiten (z. B. `/en/send-flowers-vienna`), die bisher fehlten. Seiten mit Platzhalter-Abschnitt werden nicht gelistet. Nach dem Deploy die Kind-Sitemaps in Search Console prüfen (Indexierung pro Sprache/Typ).
- **Listen- und Anlassseiten im Roh-HTML:** die vier `loading.tsx` unter `/blumen` und `/anlaesse` entfernt; H1, Intro und (ohne Filter) die Produkte stehen direkt in `<main>` statt in einem versteckten Streaming-Fragment hinter dem Footer. Gefilterte Varianten streamen weiter hinter dem Skeleton.
- **bloomery.at → blumora.at in einem Schritt:** `src/proxy.ts` leitet die Altdomain vor dem internen Umschreiben mit einem 301 auf die kanonische URL um (`src/lib/legacy-host.ts`, löst `/de/…`, deutsche Segmente unter Fremdsprachen und Slash am Ende gleich mit auf; `/api` bleibt erreichbar). Die Regeln in `next.config.ts` bleiben als Rückfall. Nach dem Deploy per curl prüfen, dann in Search Console die Adressänderung einreichen.
- **Slash am Ende:** `/blumen/` antwortet mit 308 auf `/blumen` statt mit 200.
- **JSON-LD je Sprache:** `productLd`/`breadcrumbLd` zeigen auf die URL der Seitensprache (vorher z. B. `/produkt/…` auf `/en/product/…`, und auf englischen Themenseiten eine deutsche 404-URL).
- **Tracking-Parameter:** `utm_*`, `gclid`, `fbclid`, `srsltid` setzen Listen-Seiten nicht mehr auf noindex (`hasFilterParams` in `src/lib/shop-filters.ts`, nur Filter- und Sortierparameter zählen).
- **Interne Links:** Startseite und `/lieferung` jeder Sprache verlinken die Kern-Themenseiten der Sprache (DE: Blumenversand Wien, heute liefern, Wochenende, Rosen, Geburtstag; andere Sprachen: die ersten sechs Seiten der Sprachdatei). Überschrift mit vorhandenen Texten („Mehr entdecken“ / „Weitere Anlässe & Themen“), keine neuen i18n-Schlüssel, keine Footer-Linkliste.
- **LCP Themenseiten:** Produktbilder unter dem Hero werden nicht mehr vorgeladen (`priorityCount={0}`).
- **Tests:** neu `sitemap`, `robots`, `metadata`, `seo-jsonld`, `legacy-host`, `home-topic-links`, `proxy-seo` (Unit) und `tests/e2e/seo.spec.ts` (Roh-HTML, Status, Canonical, hreflang, Weiterleitungen, Sitemap; noch nicht ausgeführt). Keine Inhaltsänderung, daher keine Content-Migration.
- Offen (bewusst nicht umgesetzt): hreflang zwischen gleichwertigen Themenseiten verschiedener Sprachen, lastmod, Kannibalisierung DE (Titel/H1, braucht Migration), Kontextlinks Kategorie/Anlass → Themenseite, JS-Größe der Produktseite.

## 2026-12-05 – SEO Programmatik: Indexierbarkeits-Gate, Produktauswahl der Themenseiten, drei neue Seiten
- **Gate statt Bauchgefühl:** `src/lib/seo/indexability.ts` (rein) prüft Themenseiten aller Sprachen, Kategorien und Anlässe. Harte Kriterien (unter 4 bestellbaren Produkten, Platzhalter, Sprache nicht live/unübersetzt, Duplikat) → `noindex, follow` und nicht in der Sitemap; weiche (unter 6 Produkten, unter 250 Wörtern eigener Text, gleiche Produkte wie eine andere Seite, deckt sich mit Kategorie/Anlass) bleiben indexierbar, werden aber im Test gegen eine Baseline gehalten, die nur schrumpfen darf. Durchgesetzt in `generateMetadata` von `/[slug]`, `/blumen/[category]`, `/anlaesse/[slug]`, in `sitemap-entries.ts` und auf der Startseite (nur bestehende Themenseiten werden verlinkt). URLs bleiben erreichbar; mit mehr Produkten kommen Seiten automatisch zurück. Doku: `docs/seo/INDEXIERBARKEIT.md`.
- **Auswirkung heute:** keine Themenseite fällt durch. Kategorien `saisonal`, `blumenboxen` (je 2 Produkte), Anlässe `geburt` (2), `hochzeit` (3) sind jetzt in allen Sprachen noindex und raus aus der Sitemap (bis zu 100 dünne URLs); `bestseller`/`neu` waren es schon.
- **Produktauswahl:** eine Auswahlfunktion `src/lib/landing-products.ts` (Seite, Gate, Tests) mit neuen Filterfeldern `pin`, `sort`, `diversify`, `maxPrice` (auch im Admin). Migration `2026-12-05-seo-landing-filters` (nur unveränderte Filter): Versand-, Same-Day-, Ausland-, Wochenend- und EN-Hotelseiten zeigen nicht mehr dieselben acht Rosensträuße; Hochzeitsseiten (14 Sprachen) und Geburtsseiten (bks, fr) zeigen 8 bzw. 5 statt 3/2 Produkte; „Blumen zu Weihnachten“ zeigt die Weihnachts- und Adventskränze zuerst. Repo-JSON und `landing-pages-wave1.ts` gespiegelt.
- **Neue Seiten (Inhaber-Stärken):** `/blumen-ins-krankenhaus-liefern-wien`, `/en/hospital-flower-delivery-vienna`, `/blumen-ins-hotel-liefern-wien` (Migration `2026-12-05-seo-landing-wave2`, nur fehlende Slugs). Nur belegte Fakten (23 Bezirke, Zeitfenster 9–22, Same-Day/Express laut FAQ, Rezeption laut `f-business`), keine erfundenen Krankenhausregeln. Bestehen alle harten und weichen Kriterien. Bewusst nicht gebaut: Bezirks-, Farb-, Größen-, Budgetseiten, EN-Express/Sonntag/Abend.
- **Nicht umgesetzt:** hreflang zwischen Themenseiten verschiedener Sprachen (`alternateKey`) – widerspricht der Entscheidung der Sitemap-Umsetzung (Themenseiten sind keine Übersetzungen voneinander); Lieferfakten-Komponente auf Themenseiten, Regel „Weiße Blumen“ (braucht Bestätigung, ob `colors[0]` die dominante Farbe ist), Bezirkstabelle, Gerbera-Filter.
- **Tests:** neu `indexability.test.ts` (+ Baseline `tests/unit/fixtures/seo-soft-baseline.json`, 436 Einträge, davon 269 `thin-text`), angepasst `sitemap.test.ts`, `landing-pages.test.ts`.
- **Offen (extern):** Search-Console-Export „Gefunden – zurzeit nicht indexiert“ mit dem Gate abgleichen; passende Sträuße im Admin ehrlich mit „Hochzeit“/„Geburt“ taggen; echte Bestseller markieren; Übergabe im Krankenhaus (Empfang/Station) klären.

## 2026-12-05 – SEO International: hreflang der Themenseiten, Startseiten-Titles, Sprachlinks
- **hreflang zwischen gleichwertigen Themenseiten:** feste Tabelle `src/lib/landing-hreflang.ts` (Lieferung, aus dem Ausland, Florist, Same Day, Rosen, Trauer, Valentinstag; Krankenhaus und Hotel DE/EN). Seiten-Metadaten (`[slug]/page.tsx`) und Sitemap nutzen dieselbe Funktion; Mitglied ist nur, wer existiert und das Indexierbarkeits-Gate besteht, daher immer reziprok. Muttertag, Namenstage, nationale Feste bleiben ohne hreflang (Datum je Land verschieden). Keine Inhaltsänderung, keine Migration.
- **Startseiten-Titles in 24 Sprachen:** Keyword zuerst, Marke am Ende (z. B. EN „Flower Delivery Vienna, Austria – Same Day & Sundays | Blumora“, FR mit „Autriche“, DE „Blumen bestellen & liefern in Wien – auch sonntags | Blumora“); Descriptions in de, en, fr, tr, bks, ru, uk, ro, pl, da, fi neu und ≤ 160 Zeichen, Express „je nach Verfügbarkeit“. Tschetschenisch unverändert. Migration `2026-12-05-seo-home-titles` (nur unveränderte Werte). PWA-Manifest-Name = Markenname statt SEO-Title.
- **Lieferseiten EN/TR** ohne Dublette zum Startseiten-Keyword: „Send Flowers to Vienna, Austria – How Delivery Works“, „Viyana'ya çiçek gönder – teslimat nasıl işler“ (Migration `2026-12-05-seo-delivery-page-titles`).
- **Doppelte Marke im Title** („… | Blumora | Blumora“, 15 Themenseiten in it/fi/sq/cs) wird in `pageMetadata` abgefangen (`withoutTrailingBrand`), auch für künftige Admin-Eingaben.
- **Sprachliste im Footer:** alle Live-Sprachen als echte Links auf ihre Startseiten (`lang`/`hrefLang`), vorhandener Text „Sprache“, kein neuer i18n-Schlüssel.
- **llms.txt:** neuer Abschnitt „Sprachen“ mit den Startseiten aller Sprachen und den englischen Einstiegsseiten.
- **Rechtstexte in Fremdsprachen:** `noindex, follow` jetzt mit selbstreferenzierendem Canonical statt Canonical auf Deutsch.
- **Tests:** neu `landing-hreflang.test.ts`; erweitert `sitemap`, `metadata`, `content-migrations`, `llms`; E2E `seo.spec.ts` an hreflang der Themenseiten angepasst (nicht ausgeführt). 796 Unit-Tests grün.
- **Bewusst nicht umgesetzt:** `x-default` auf Englisch (Inhaber-Entscheidung), Widerrufsformular noindex vs. Sitemap (P3), Lieferseiten-Titles der übrigen Sprachen (erst mit Search-Console-Daten Seite × Suchanfrage).
- **Offen (extern):** neue fremdsprachige Titles muttersprachlich gegenlesen (v. a. tr, bks, ru, uk, ro, pl, ar, fa); nach Deploy Sitemap neu einreichen und hreflang-Fehler per URL-Prüfung kontrollieren; Bewertungen im Admin übersetzen; Altdomain direkt ohne `/de` weiterleiten.

## 2026-12-05 – SEO On-Page: Express/Sonntag auf den Themenseiten, eine URL je Suchintention, Titles
- **Express 1–2 Std. und Sonntag sichtbar:** neue Abschnitte auf `/blumen-heute-liefern-wien` („Express in 1–2 Stunden“), `/blumen-am-wochenende-liefern` („Express auch am Sonntag“), `/blumenversand-wien` („Heute, express oder am Sonntag“, „An Firmen, Hotels und Krankenhäuser“ mit Links auf Büro-/Hotel-/Krankenhausseite), EN `/en/same-day-flower-delivery-vienna` (Express + „Sunday flower delivery in Vienna“), `/en/send-flowers-from-abroad` (Express/Sonntag, „In your language … WhatsApp“), `/en/send-flowers-vienna` (Express-Absatz). Wortlaut wie FAQ `f-express`, immer mit „je nach Verfügbarkeit / subject to availability“ und Bestellschluss; `f-express` (und wo fehlend `f-today`) in den FAQ-Listen.
- **Rollen statt Kannibalisierung:** Startseiten-H1 „Blumen liefern lassen in ganz Wien“; `/blumenversand-wien` Title „Blumenversand Wien: Ablauf, Kosten, Lieferzeit“, H1 „Blumenversand in Wien – so kommen deine Blumen an.“; `/lieferung` „Lieferkosten & Lieferzeiten in Wien“, H1 „Lieferung in Wien: Kosten, Tage und Zeitfenster“ (EN „Delivery Areas, Fees & Times in Vienna“). Wochenendseite auf Sonntag zugespitzt (Title „Blumen am Sonntag liefern lassen in Wien“, Slug bleibt), Feiertage verlinkt (Muttertag, Vatertag, Valentinstag). EN „from abroad“ nicht mehr auf UK/USA verengt.
- **Titles ≤ 60 Zeichen (DE/EN):** `/blumen-zum-geburtstag`, `/rosen-liefern`, Anlass Geburtstag, `/en/flowers`; außerdem die noch nicht ausgerollten Titles der EN-Liefer- und Krankenhausseite gekürzt („Send Flowers to Vienna, Austria – How It Works“, „Hospital Flower Delivery Vienna – Get-Well Flowers“).
- **Themenseiten mit Trust-Leiste** (`settings.trust`) unter dem Hero und WhatsApp-Zeile im FAQ-Block (vorhandene Texte, kein neuer i18n-Schlüssel). **Hero-Fakt „Lieferung in ganz Wien“** kommt zurück: Bedingung jetzt „alle 23 Bezirke haben eine aktive Zone“ (`coversAllOfVienna`), die aktive NÖ-Zone blendet ihn nicht mehr aus. **Anlass-Seiten:** FAQPage-JSON-LD wie sichtbar, `f-card` („kommt bald“) durch `f-today` ersetzt.
- **Migration** `2026-12-05-seo-onpage` (`src/lib/content-updates-onpage.ts`): ändert nur Werte, die noch dem alten Repo-Text entsprechen; Abschnitte/FAQ-IDs nur einmal (kein zweiter Express-Abschnitt, wenn im Admin schon einer existiert). Repo-JSON und `landing-pages-wave1.ts` gespiegelt.
- **Tests:** neu `seo-onpage.test.ts` (Migration alt→neu, idempotent, Admin-Edits bleiben, Express nur mit Bedingung, Links existieren, Längen DE/EN, `coversAllOfVienna`); `content-migrations.test.ts` angepasst, Baseline `seo-soft-baseline.json` um 3 behobene `thin-text` verkleinert. 806 Unit-Tests grün, ESLint ohne Warnung; `tsc` meldet nur veraltete `.next/types/validator.ts` (Konfigurator-Routen eines anderen Builds).
- **Bewusst nicht umgesetzt:** neue FAQs `f-sunday`/`f-whatsapp`/`f-abroad`/`f-hospital` (bräuchten geprüfte Übersetzungen in 24 Sprachen), Kategorie-Texte unter dem Grid, `imageAlt` für Themenseiten, EN-Restaurant-Abschnitt (Übergabe ungeklärt), eigene EN-Sonntagsseite (erst mit Nachfrage-Signal).
- **Offen (extern/Inhaber):** Express-Formulierung bestätigen (frühestes Fenster kann bis ~3 Std. nach Bestellung enden), Übergabe im Krankenhaus/Restaurant, WhatsApp wirklich 24/7, Search Console Seite × Suchanfrage für die Rollenverteilung prüfen, Saisonblock der Startseite ab ~10.12. auf Weihnachten.

## 2026-12-05 – SEO Schema: Händlereinträge, Varianten-URLs, Merchant-Feed
- **Produkt-Markup für Händlereinträge:** `productLd` (`src/lib/seo.tsx`) gibt statt `AggregateOffer` ein `Offer` je Größe aus; Sträuße mit mehreren Größen als `ProductGroup` (`variesBy` size, `hasVariant` mit eigener `sku` `<id>-<größe>` und Offer-URL `?groesse=`). Offer mit `itemCondition`, `seller` (`#organization`), Sale als `StrikethroughPrice` + `priceValidUntil`. Auf-Anfrage-Sträuße `MadeToOrder` statt `PreOrder`; „Preis folgt“ weiter ohne Offer.
- **Varianten-URL:** `/produkt/<slug>?groesse=l` wählt die Größe vor (Bild, Preis, Verfügbarkeit) – Konfigurator und Galerie lesen den Parameter über `useSyncExternalStore` (`src/hooks/use-size-from-url.ts`), statische Seite bleibt ohne Suspense, kein `select_item`-Tracking, Canonical ohne Parameter. Preis- und Warenkorblogik unverändert.
- **OnlineStore:** `@id`, `logo`, `hasMerchantReturnPolicy` (Schnittblumen: keine Rückgabe laut AGB/FAGG) und ein `hasShippingService` für AT mit dem höchsten Zonenpreis (Default Wien = 7,90 €). `WebSite` mit Site-Name „Blumora“ nur auf `/`. Breadcrumbs von Themenseiten, Über uns, Abo, Geschenksets, Shop- und Anlass-Seiten beginnen mit der Startseite.
- **Bewertungen:** `aggregateRating` nur noch aus echten, verifizierten Produktbewertungen, deren Durchschnitt die Produktseite jetzt sichtbar zeigt (`src/lib/review-rating.ts`); `product.rating` geht nicht mehr ins Markup. Heute gibt es keine solchen Bewertungen → kein Rating im Markup.
- **Merchant-Feed:** `/feeds/google-merchant.xml` (DE) und `/feeds/google-merchant-en.xml` (EN), reiner Builder `src/lib/merchant-feed.ts`, Daten über `cms.ts`, stündlich neu, `noindex`. Ein Artikel je Größe (repo: 174), `identifier_exists=no`, Taxonomie 2899/543558/6267, Versand als ein AT-Preis. Neue Env `MERCHANT_FEED_SHIPPING_REGIONS` (Default `Wien`; `Wien,Niederösterreich` → 20 €). Keine Content-Migration nötig.
- **FAQPage:** kein weiterer Ausbau (Google zeigt FAQ-Rich-Results seit 2026-05-07 nicht mehr), Vermerk in `docs/seo/ONPAGE.md` #10.
- **Tests:** neu `seo.test.ts`, `merchant-feed.test.ts`; angepasst `seo-jsonld.test.ts`, `price-pending.test.ts`; E2E-Fall `?groesse=l` in `tests/e2e/product.spec.ts` (nicht ausgeführt). Doku: `docs/seo/MERCHANT-CENTER.md`.
- **Offen (Inhaber/extern):** Versandoption A (7,90 €) oder B (20 €) wählen; Rückgaberegel für Topfpflanzen bestätigen (dann Offer-Override); Merchant Center anlegen, Domain beanspruchen, Feed-Abruf täglich, Free Listings, Ads verknüpfen; nach Deploy Rich-Results-Test und Search Console „Händlereinträge“ prüfen.

## 2026-12-05 – SEO Offpage: Outreach rechtssicher, Presseseite, Bewertungslinks
- **Outreach nur mit Rechtsgrundlage (§ 174 TKG 2021, ECG-Liste):** Kontakte haben jetzt „Rechtsgrundlage“ (Einwilligung / Bestandskunde / Presse: Themenvorschlag / Einkauf: Partneranfrage), „Einwilligung am“, „Nachweis“, „ECG geprüft am“. Ohne vollständige Grundlage wird nichts gesendet – geprüft in der Empfängerliste (ausgegraut, Chip „Rechtsgrundlage fehlt“), beim Einplanen (übersprungen mit Grund) und direkt vor dem Versand (auch schon geplante Mails und Nachfassen). Presse nur für Kategorie Presse/Community, Einkauf nur für Florist. Bestehende Kontakte sind damit gesperrt, bis die Grundlage eingetragen ist (keine Datenmigration nötig). Änderungen stehen im Verlauf, CSV-Export und -Import kennen die neuen Spalten, Filter „Rechtsgrundlage“. Code `src/lib/outreach/legal.ts`; Doku `docs/OUTREACH.md` → „Rechtliches“.
- **Entwurfs-Platzhalter blockiert:** Vorlagen mit `[…]`/`[Artikeltitel]` (eckige Klammern ohne Link) werden weder eingeplant noch gesendet.
- **Neue Outreach-Kategorien:** Presse/Redaktion, Community/Expat, Hochzeitsplanung, Eventlocation (Import erkennt z. B. „Redaktion“, „Magazin“, „Expat“, „Hochzeit“, „Location“, „Palais“). Startvorlagen V1–V7 aus `docs/seo/OUTREACH-LISTEN.md` bewusst nicht als Startvorlagen angelegt (enthalten Platzhalter, sind Entwürfe).
- **Presseseite `/presse` und `/en/press`:** Kurzbeschreibung, Fakten auf einen Blick (23 Bezirke, Mo–So mit Feiertagsausnahmen, Zeitfenster 9–22 Uhr, Same Day bis 18:30/So 17:45, Express je nach Verfügbarkeit, Partner-Floristik, 25 Sprachen, WhatsApp, früher bloomery.at), Pressekontakt office@blumora.at, Logo-Download. Keine Gründungsgeschichte, kein Zitat, kein „Bekannt aus“. Footer-Link „Presse“ nur auf DE/EN (neuer Schlüssel `layout.footer.links.press` in allen 25 Sprachen), Sitemap DE/EN, andere Sprachen `noindex`. URL-Segment `presse` in allen Sprachen übersetzt (`src/i18n/paths.ts`). Migration `2026-12-05-seo-press-page` (Seite und EN-Übersetzung nur, wenn noch nicht vorhanden).
- **Bewertungslinks Google/Trustpilot:** neues Einstellungsfeld `reviewLinks` (Admin → Einstellungen → „Bewertungsplattformen“). Gesetzt, erscheinen sie nach dem Absenden einer eigenen Bewertung auf `/bewertung` und in der Bewertungs-Mail – für alle Kund:innen gleich, unabhängig von den Sternen, ohne Anreiz. Nur Links, die wirklich auf Google bzw. trustpilot.com zeigen (`src/lib/review-links.ts`), `review_clicked`-Tracking greift automatisch. Neue Texte in allen 25 Sprachen (`reminders.reviewForm.alsoPublicTitle/-Text`, `mail.reviewRequest.alsoPublic`). Leer = unsichtbar, daher keine Content-Migration.
- **Altdomain (OP-03):** war schon umgesetzt (`src/lib/legacy-host.ts`); `INTERNATIONAL.md` I-13 („kein Repo-Fix möglich“), `INTERNAL-LINKING.md` §1.8 und `OFFPAGE.md` korrigiert.
- **Tests:** neu `outreach-legal.test.ts`, `press-page.test.ts`, `review-links.test.ts`; angepasst `outreach-queue.test.ts`, `outreach-service.test.ts` (Kontakte mit Einwilligung). 88 Testdateien / 856 Unit-Tests grün, ESLint ohne Warnung; `tsc` meldet nur die veralteten `.next/types/validator.ts`-Einträge (Konfigurator-Routen eines anderen Builds).
- **Bewusst nicht umgesetzt:** Startvorlagen V1–V7 und Admin-Aktion „fehlende Startvorlagen ergänzen“ (OP-11-Rest), Bezirks-Lieferübersicht/Guide-Ausbau (OP-14, braucht eigene Abstimmung), Partner-Badge (OP-15), llms.txt-Eintrag für die Presseseite.
- **Offen (extern/Inhaber):** Einschätzung zu § 174 TKG/ECG (insb. „Presse: Themenvorschlag“ und „Einkauf: Partneranfrage“) vor dem ersten echten Versand von WKO-Rechtsservice oder Anwalt bestätigen lassen; Rechtsgrundlagen der vorhandenen Kontakte eintragen; Google-Unternehmensprofil, Bing Places, Apple Business Connect, Trustpilot anlegen und die Bewertungslinks im Admin eintragen; Search-Console-Adressänderung bloomery.at → blumora.at nach Deploy; für die Presseseite Gründungsgeschichte, Ansprechperson und Pressefotos liefern; Tschetschenisch-Texte (Bewertungslinks) und Fremdsprachen-Labels „Presse“ muttersprachlich prüfen.

## 2026-12-05 – GEO: KI-Crawler, llms.txt, Zahlarten-FAQ, Organization, GEO-Report
- **Crawler-Zugang abgesichert:** `src/lib/geo/robots-eval.ts` wertet robots-Regeln nach RFC 9309 aus (spezifischste Gruppe, längster Treffer, Allow bei Gleichstand). `robots.test.ts` prüft, dass OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, Perplexity-User, Claude-SearchBot/-User, ClaudeBot, Bingbot, Googlebot, Google-Extended, Applebot(-Extended) und DuckAssistBot alle Inhaltsseiten aller 25 Sprachen, `/llms.txt`, `/llms-full.txt` und die Sitemap lesen dürfen und dass es nur eine `*`-Gruppe gibt. Neu gesperrt sind nur die lokalisierten Warenkorb-, Checkout- und Konto-Pfade (`/en/cart`, `/tr/sepet` …, `src/lib/robots-rules.ts`).
- **Zahlarten-FAQ in 25 Sprachen:** `f-payment` nennt jetzt die Zahlarten, die der Checkout gerade anbietet. Das geht über den Platzhalter `{zahlungsarten}` (`src/lib/faq-tokens.ts`), gefüllt aus `getAvailablePaymentMethods` mit übersetzten Labels und der Aufzählung der jeweiligen Sprache. Das wirkt auf der FAQ, den Themenseiten, im FAQPage-JSON-LD und in llms-full.txt. Gibt es keine Zahlart, entfällt der Satz. Hinweis im Admin-FAQ-Editor. Migration `2026-12-05-geo-faq-payment-methods` ändert nur Antworten, die noch mit dem alten Repo-Satz beginnen.
- **Neue FAQ „Kann ich aus dem Ausland Blumen nach Wien schicken?“ (`f-abroad`)** auf Deutsch und in 23 Übersetzungen. Sie enthält nur Fakten des Inhabers: weltweit online bestellen, Shop in 25 Sprachen, alle 23 Bezirke, persönliche WhatsApp-Hilfe, Zahlarten über den Platzhalter. Auf `/en/send-flowers-from-abroad` steht sie an erster Stelle. Tschetschenisch zeigt vorerst Deutsch. Migration `2026-12-05-geo-faq-abroad` (nur wenn noch nicht vorhanden).
- **llms.txt / llms-full.txt:** `Datenstand` (Wiener Datum), „alle 23 Wiener Bezirke (PLZ 1010–1230)“ plus NÖ-Zone, Express-Zeile aus `f-express` mit Bedingung, künftige Liefersperren, Zahlarten aus `getAvailablePaymentMethods` statt nur „aktiviert“, englische FAQ in `llms-full.txt` und bei Anfrage-Sträußen „Bestellung: nur auf Anfrage“.
- **Organization-JSON-LD:** `description`, `slogan`, `areaServed` (Wien + Bundesland je aktiver Zone), `knowsLanguage` (alle Live-Sprachen), `contactPoint` (Telefon/E-Mail; WhatsApp mit 24/7 nur bei `whatsappSupport247`). Nicht ergänzt: Wikidata-ID (ungeprüft) und `availableLanguage` (offen).
- **Attribution:** neuer Kanal `claude` (claude.ai/anthropic).
- **GEO-Report:** reine Prüf-Bibliothek `src/lib/geo/{facts,audit}.ts` mit den Checks R, L, F, K, B, T und M. Sie liest Uhrzeiten in allen Schreibweisen (auch arabisch-indische Ziffern), Beträge, Zahlarten und deutsche Wochentage. Dazu die Admin-Ansicht **„SEO & KI“ (`/admin/seo`)** mit Befunden, einer Matrix 25 Sprachen × Kauf-Fragen und bezahlten Bestellungen pro KI-Kanal (30/90 Tage, aus den Bestelldaten), sowie der Live-Check `npm run geo:live` (`scripts/geo-live-check.mjs`, nur GET, höchstens 20 Abrufe, JSON und Exit-Code). Der Live-Lauf am 2026-12-05 brauchte 13 Abrufe; alle Prüfungen waren grün. Es gibt keine Scores und keine Abfragen an KI-Dienste.
- **Befunde des Reports auf dem Repo-Stand mit Live-Zahlarten:** „Google Pay“ in 59 Themenseiten-Abschnitten (F-3); die Presseseite nennt „früher bloomery.at“ (B-1, steht im Widerspruch zu GEO.md §5 / EU-Marke); LinkedIn ist ein Personenprofil (B-2); Ortszeit-Umrechnungen auf RO/BG/FI-Seiten (F-1, gewollt). Live kommt der Umland-Widerspruch dazu (F-4), bis Liefertage und Hinweis im Admin übereinstimmen.
- **Tests:** neu `geo-audit.test.ts` und `faq-tokens.test.ts`; erweitert `robots.test.ts`, `llms.test.ts`, `content-migrations.test.ts`, `seo.test.ts` und `attribution.test.ts`. Ergebnis: 90 Testdateien, 885 Unit-Tests grün, ESLint ohne Warnung. `tsc` meldet nur die veralteten `.next/types/validator.ts`-Einträge.
- **Bewusst nicht umgesetzt:** „Google Pay“-Texte auf den Themenseiten (erst nach O-4), FAQ zu Sprachen des Service, Krankenhaus und Feiertagen (O-2, O-5, O-6), Sperrtage als Satz auf `/lieferung` (G-7, neuer Message-Key × 25), IndexNow (G-10).
- **Offen (Inhaber/extern):** Liefertage oder Hinweis der Zone „Wien Umland (NÖ)“ im Admin angleichen; Google Pay klären (O-4); „früher bloomery.at“ auf der Presseseite rechtlich prüfen oder entfernen (O-7); LinkedIn-Unternehmensseite anlegen; die neuen FAQ-Übersetzungen muttersprachlich gegenlesen und die Tschetschenisch-Übersetzung liefern; Bing Webmaster Tools; Netlify-Bot-Regeln prüfen.

## 2026-12-05 – GEO, zweiter Durchgang: Liefersperren als Text, AboutPage/ContactPage, IndexNow
- **Nachgeprüft:** GEO-Bibliothek, Admin-Tab „KI & GEO“, `npm run geo:live`, Zahlarten-FAQ, `f-abroad`, llms.txt, Crawler-Regressionstest und Kanal `claude` aus dem ersten Durchgang sind vorhanden, und ihre Tests laufen.
- **Liefersperren als Satz (G-7):** `/lieferung` nennt in allen 25 Sprachen die kommenden Sperrtage aus `settings.blackoutDates`, z. B. „An diesen Tagen liefern wir nicht: Freitag, 25. Dezember 2026; …“. Das Datum ist lokalisiert, angezeigt werden höchstens 10 Tage. Ohne künftige Sperrtage entfällt der Satz. Dafür gibt es den neuen Message-Key `content.delivery.noDeliveryOn` (× 25) und die reine Funktion `upcomingBlackoutDates` in `delivery.ts`, die jetzt auch `llms.txt` nutzt. Ob die Live-Sperrtage stimmen, muss der Inhaber bestätigen (O-6).
- **Entität auf Über-uns und Kontakt (G-4):** `AboutPage` bzw. `ContactPage` mit derselben `OnlineStore`-Entität als `mainEntity` wie auf der Startseite (gleiche `@id`, Kontaktpunkte, Sprachen, Gebiet) in jeder Sprache (`entityPageLd` in `seo.tsx`).
- **IndexNow (G-10), env-aktiviert über `INDEXNOW_KEY`:** Nach dem Speichern eines Produkts, einer deutschen Themenseite, einer FAQ oder eines Liefergebiets werden die öffentlichen URLs aller Live-Sprachen gemeldet, per `after()`, also nach der Antwort. Fehler werden nur protokolliert. Die Schlüsseldatei liegt unter `/indexnow-key.txt`. Ohne Variable wird nichts gesendet und die Datei liefert 404. Doku: `docs/seo/INDEXNOW.md`, `.env.example`.
- **Tests:** neu `indexnow.test.ts`; erweitert `seo.test.ts` (AboutPage/ContactPage) und `delivery.test.ts` (Sperrtage). Ergebnis: 100 Testdateien und 965 Tests grün, ESLint ohne Warnung. `tsc` meldet nur die veralteten `.next/types/validator.ts`-Einträge eines anderen Builds.
- **Bewusst nicht umgesetzt:** `f-abroad` auf Tschetschenisch (keine geprüfte Übersetzung). `f-languages`, `f-hospital` und `f-holidays` warten auf die Inhaber-Antworten O-2, O-5 und O-6. „Google Pay“ auf den Themenseiten wartet auf O-4. Die Umland-Liefertage (G-1) werden im Admin geändert, nicht im Code.
- **Offen (Inhaber/extern):** `INDEXNOW_KEY` in Netlify setzen und Bing Webmaster Tools bestätigen (E-4). Außerdem E-1 bis E-7 und O-1 bis O-7 aus `docs/seo/GEO.md` §11.

## 2026-12-05 – SEO-Modul im Admin: Search Console (API + CSV), Chancen-Score, Aufgabenliste
- **Neues Modul `/admin/seo` („SEO & KI“)** mit Tabs Aufgaben, Suchanfragen, Quick Wins, Seiten, Kannibalisierung, Länder & Sprachen, Indexierung, Organischer Umsatz, Daten und „KI & GEO“ (der bisherige GEO-Report, jetzt `?tab=ki`, Komponente `src/components/admin/seo/geo-report.tsx`). Nur lesend: ändert keine Live-Seite, keine Inhalte, nichts bei Google; schreibt nur eigene `data`-Dokumente (`seo-*`) über `cms.ts`. Keine Content-Migration, keine neuen i18n-Schlüssel.
- **Datenquellen:** CSV-Import der Search-Console-Exporte (Route `POST /admin/seo/import`, Admin-Cookie + gleiche Herkunft, max. 5 MB; Kopfzeilen EN/DE, Zahlen in beiden Formaten, Vergleichs-Export = zwei Zeiträume, Export „gefiltert auf Seite“ = Suchanfrage × Seite). Optional Search Console API, env-aktiviert (`GSC_SERVICE_ACCOUNT_JSON`, `GSC_SITE_URL`, optional `GSC_SYNC_DAYS`, `GSC_URL_INSPECTION_DAILY`): Service-Account-JWT mit `node:crypto` (nur Lese-Scope, keine neue Abhängigkeit), täglicher Sync über `/api/cron/seo-sync` + `netlify/functions/cron-seo-sync.mts` (letzte Tage ersetzen, Backfill ein Monat pro Lauf bis 16 Monate, Sitemap-Status, optionale URL-Prüfung). Ohne Env antwortet der Cron „skipped“. Fehler nur mit Status und Pfad.
- **Rein und getestet:** Normalisierung, CSV-Parser, Monats-Shards, Aggregation, CTR-Kurve (Annahme, mit eigenen Daten geschrumpft, monoton), Suchabsicht, Opportunity Score (Rechenbeispiel aus `docs/seo/SEO-MODUL.md` §6.4 = 52), Quick Wins, Gewinner/Verlierer, Keyword-Tracking (Ziel- vs. rankende URL), Kannibalisierung (Sprachvarianten getrennt), Landingpage-Umsatz, Indexierungs-Übersicht (Sitemap vs. Impressionen), Länder × Sprache, Aufgabenliste (Bündelung je Aktion und Seite, stabile IDs, Status, Baseline und Vorher/Nachher nach 28 Tagen, Verworfenes erst bei +20 Punkten zurück).
- **Organischer Umsatz:** Google/Bing plus Verweise von DuckDuckGo, Ecosia, Yahoo, Yandex, Startpage, Qwant, Brave, Seznam u. a. (heute in `classifyChannel` „Andere Website“; `attribution.ts` unverändert). Bezahlt, ohne Testzahlungen (`isTestOrder` aus `analytics-dashboard.ts` exportiert, Verhalten gleich), Teilerstattungen abgezogen, Rohertrag mit Fallback Umsatz × Marge. Hinweis, wenn seit dem Ads-Start (2026-12-03) Google-, aber keine Google-Ads-Bestellungen kommen (Auto-Tagging prüfen).
- **Startwerte:** die acht Inhaber-Keywords mit Ziel-URL aus `KEYWORD-MAPPING.md` und der Stichtag 2026-12-03 (Positionen, 2.646/1.899/753/540, 3.080 Impressionen, 88 Klicks, 257 externe Links) werden beim ersten Öffnen angelegt.
- **Tests:** neu `seo-csv-import`, `seo-normalize`, `seo-score`, `seo-analysis`, `seo-organic`, `seo-tasks`, `seo-shards`, `seo-gsc-api` (JWT mit generiertem Schlüssel, API mit gemocktem fetch, Sync mit Backfill), `seo-load` (Loader + alle Tabs gerendert); `netlify-cron` erweitert. 99 Testdateien / 955 Tests grün, ESLint ohne Warnung; `tsc` meldet nur die veralteten `.next/types/validator.ts` eines anderen Builds. Doku: `docs/SEO-DASHBOARD.md`, `.env.example`, Verweise in `docs/ADMIN.md`, `docs/ANALYTICS.md`, `docs/MAIL.md`, `docs/seo/GEO.md`, `docs/seo/SEO-MODUL.md`.
- **Bewusst nicht umgesetzt:** Spaltenzuordnung von Hand für unbekannte CSV-Kopfzeilen und ZIP-Upload, Umami-Filter (Filternamen erst gegen die echte API prüfen), Tageswechsel bei Kannibalisierung, eigener Kanal `other_search`, E2E-Smoke-Test (Playwright nicht ausgeführt).
- **Offen (extern/Inhaber):** Baseline-Export aus Search Console jetzt ziehen und importieren (3 Monate + 28 vs. 28 Tage, dazu je Seite `/`, `/en`, `/blumenversand-wien`), bevor die On-Page-Änderungen live gehen; Service-Account anlegen, in Search Console als Nutzer „Eingeschränkt“ eintragen, Env in Netlify setzen; je einen DE- und EN-Export zur Bestätigung der Kopfzeilen; Google-Ads-Auto-Tagging prüfen; Wertbasis (Rohertrag) bestätigen.

## 2026-12-05 – SEO Offpage, zweiter Durchgang: PR-Entwürfe im Outreach-Tool, Partner-Badge, Presse in llms.txt
- **Nachgeprüft:** Rechtsgrundlage/ECG-Sperre (OP-01), Altdomain-301 (OP-03), Bewertungslinks (OP-05), Presseseite (OP-08) und die neuen Kategorien (OP-11) aus dem ersten Durchgang sind vorhanden, ihre Tests laufen.
- **Entwürfe V1–V7 als Startvorlagen (OP-11):** Ratgeberliste, Presse DE/EN, Communitymedien, Expat EN, Hotel-Concierge EN, Hochzeitsplanung DE/EN, Eventlocation (`src/lib/outreach/starter-templates.ts`, Namen beginnen mit „Entwurf“). Nur belegte Fakten; Express immer mit „je nach Verfügbarkeit“. Gründungsgeschichte, Ansprechperson, ChatGPT-/Umsatzkennzahlen und „vorher bloomery.at“ stehen als `[…]`-Platzhalter mit Freigabehinweis – solche Vorlagen werden weder eingeplant noch gesendet, bis alle Klammern ersetzt sind. Die Vorlagenliste zeigt „Entwurf – Platzhalter offen“.
- **„Fehlende Startvorlagen ergänzen“:** Startvorlagen werden nur beim ersten Lesen angelegt; in einer bestehenden Liste (Produktion) erscheint jetzt ein Hinweis mit Knopf unter Admin → Outreach → Vorlagen. Ergänzt nur fehlende IDs, bestehende und bearbeitete Vorlagen bleiben unverändert (`missingStarterTemplates`, `addMissingStarterTemplatesAction`). Laufzeitdaten, daher keine Content-Migration; es wird nichts gesendet.
- **Partner-Badge (OP-15):** `public/images/brand/partner-badge.svg` („Partner-Floristik von Blumora“) und Snippet mit Markenanker, Link auf die Startseite und `rel="nofollow"` in `docs/PARTNER-PORTAL.md`. Freiwillig, nur für aktive Partner, Partner werden nur mit Zustimmung öffentlich genannt.
- **llms.txt:** „Wichtige Seiten“ verlinkt die Presseseite, sobald sie existiert.
- **Tests:** erweitert `outreach-format.test.ts` (Entwürfe, Platzhalter-Sperre, Express-Bedingung, Ergänzungslogik) und `llms.test.ts`; neu `partner-badge.test.ts`. 101 Testdateien / 974 Unit-Tests grün, ESLint ohne Warnung; `tsc` meldet nur die veralteten `.next/types/validator.ts`-Einträge eines anderen Builds.
- **Bewusst nicht umgesetzt:** Kategorie „Verzeichnis“ (Verzeichnisse trägt man selbst ein, keine Mails), OP-14 (Zonenkarten mit Bezirken stehen schon auf `/lieferung`; Ausbau des Auslands-Guides bräuchte geprüfte Übersetzungen).
- **Offen (Inhaber/extern):** nach dem Deploy unter Vorlagen „fehlende Startvorlagen ergänzen“ klicken und die Entwürfe ausfüllen; vor dem ersten Versand Rechtsprüfung (§ 174 TKG/ECG) wie im ersten Durchgang; „vorher bloomery.at“ in Presse-Pitch und auf der Presseseite rechtlich klären (EU-Marke „BLOOMERY“); Communitymedien-Fassungen muttersprachlich übersetzen lassen; Badge nur nach Rücksprache mit der Partner-Floristik weitergeben.

## 2026-12-05 – SEO-Modul im Admin, zweiter Durchgang: Nachprüfung, Tageswechsel bei Kannibalisierung
- **Nachgeprüft:** `/admin/seo` mit allen Tabs, CSV-Import-Route, env-aktivierte Search-Console-API (JWT, Sync, Cron `cron-seo-sync`), Score, Aufgabenliste, organischer Umsatz, Nav-Eintrag „SEO & KI“, `docs/SEO-DASHBOARD.md` und `.env.example` sind vorhanden; Admin-Prüfung in jeder Server Action und in der Import-Route bestätigt.
- **Tageswechsel (SEO-ADM-7):** Im API-Modus zeigt der Tab Kannibalisierung je Suchanfrage, wie oft die stärkste URL von einem Tag mit Daten zum nächsten wechselte (reine Funktionen `topPageFlips`/`withTopPageFlips` in `src/lib/seo/analysis.ts`). Viele Wechsel heißen, dass Google zwischen den Seiten schwankt. Im CSV-Modus gibt es keine Tagesdaten, die Spalte entfällt.
- **Tests:** `seo-analysis.test.ts` (Wechsel, Lücken, Gleichstand, Fenstergrenzen) und `seo-load.test.ts` jetzt auch im API-Modus (Shards → Fenster → Kannibalisierung → Tab gerendert).
- **Weiter bewusst nicht umgesetzt:** Umami-Filter (Filternamen erst gegen die echte API prüfen), eigener Kanal `other_search`, Spaltenzuordnung von Hand und ZIP-Upload, E2E-Smoke-Test (Playwright hier nicht ausgeführt).
- **Offen (Inhaber/extern):** unverändert – Baseline-Export aus Search Console vor den On-Page-Änderungen importieren, Service-Account und Env (`GSC_SERVICE_ACCOUNT_JSON`, `GSC_SITE_URL`) in Netlify setzen, Google-Ads-Auto-Tagging prüfen.

## 2026-12-05 – SEO Verlinkung: Themen-Tabelle, Kontext-Links auf Anlass-, Kategorie-, Produkt- und Themenseiten
- **Themen-Tabelle `src/lib/landing-topics.ts`:** ordnet Themenseiten je Sprache einem Thema zu (Lieferung, Same Day, aus dem Ausland, Florist, Rosen, Trauer, Krankenhaus, Hotel … aus der hreflang-Tabelle übernommen, dazu deutsche Themen wie Wochenende, Abend, Geburtstag, Budget und Saisonfenster für Advent, Weihnachten, Silvester, Valentinstag, Muttertag usw.). Saisonfenster sind Kalender-Annahmen und steuern nur, wann eine Seite in Link-Modulen vorgeschlagen wird – die Seiten bleiben ganzjährig indexierbar. Code statt Content-Feld, daher keine Content-Migration.
- **Reine Link-Funktionen `src/lib/internal-links.ts`**, alle nur mit Seiten, die das Indexierbarkeits-Gate bestehen, Anker = vorhandene Seitentitel bzw. übersetzte Anlass-/Kategorienamen:
  - **Startseite:** Kernthemen je Sprache (DE Blumenversand, heute, Wochenende, Rosen, Geburtstag; EN Hub, Same Day, Ausland, Rosen, Trauer, Hotel; sonst Hub, Same Day, Ausland, Rosen, Trauer, Florist) plus ein Saison-Platz nach Wiener Datum (heute DE „Blumen zu Weihnachten“, ab 20.01. Valentinstag).
  - **`/lieferung`:** Hub, heute, Wochenende, Abend, Krankenhaus, Hotel (je nach Sprache), Same-Day-Seite nur bei eingeschalteter Same-Day-Lieferung.
  - **Anlass- und Kategorieseiten (neu):** „Weitere Anlässe & Themen“ zwischen Listing und FAQ bzw. unter dem Listing, max. 4 Links: passende Themenseite zuerst (Geburtstag → „Geburtstagsblumen“, Gute Besserung → Krankenhaus, Rosen → „Rosen liefern“, unter 40 € → „Günstige Blumen“, EN Trauer → Funeral), dann Seiten mit passendem Produktfilter; keine Liefer-Seiten, Saisonseiten nur im Fenster. `/anlaesse/trauer` ↔ `/blumen/trauer` verlinken sich gegenseitig (≥ 80 % gleiche Produkte).
  - **Themenseiten:** fremdsprachige Seiten verlinken immer Hub und Same-Day-Seite ihrer Sprache und sind nach Art gruppiert (vorher ein Ring ohne Hub-Link); Deutsch unverändert. Breadcrumb mit Elternseite (Liefer-Seiten → Lieferung, Seiten mit genau einem Anlass → Anlass, Rosen/Trauer/Budget → Kategorie), sichtbar und im BreadcrumbList-JSON-LD, nur wenn die Liste indexierbar ist.
  - **Produktseite (neu):** „In anderen Farben“ unter dem Hero (gleiche Linie, z. B. Trauerbukett Rot → 5 weitere Farben; Trauerkränze, Bouquets, Anthurien, Weihnachtskränze), „Passt zu diesen Anlässen“ (nur indexierbare Anlässe) und „Passende Lieferoptionen“ (Same-Day-Seite nur wenn eingeschaltet und das Produkt heute machbar ist, Trauer-Seite bei Trauerprodukten, Krankenhaus-Seite bei Gute Besserung, Wochenende, immer `/lieferung`). „Das könnte auch gefallen“ bricht Gleichstände per stabilem Hash statt `sortOrder`, schließt Farbgeschwister aus und nutzt den vierten Platz, damit jedes bestellbare Produkt von mindestens einer anderen Produktseite empfohlen wird (vorher 4 Produkte ohne eingehende Empfehlung).
- **Eine Optik:** `src/components/links/link-list.tsx` für alle Link-Listen; neue Komponenten `related-topics.tsx`, `product/context-links.tsx`, `product/color-siblings.tsx`. Keine neuen Footer-Links.
- **Neue i18n-Schlüssel:** `product.links.occasions/delivery/colors` in allen 25 Sprachen; sonst vorhandene Texte („Mehr entdecken“, „Weitere Anlässe & Themen“, „Lieferung“).
- **Tests:** neu `internal-links.test.ts` (Tabelle ↔ Content, Startseite inkl. Saison, Anlass/Kategorie, Trauer-Paar, Hub/Same-Day auf allen fremdsprachigen Themenseiten, Breadcrumb-Eltern, **Klicktiefe ≤ 3 für jede Themenseite jeder Live-Sprache**, PDP-Module, Empfehlungsabdeckung); `home-topic-links.test.ts` auf `homeTopicLinks` umgestellt. 102 Testdateien / 996 Unit-Tests grün, ESLint ohne Warnung; `tsc` meldet nur die veralteten `.next/types/validator.ts`-Einträge eines anderen Builds.
- **Bewusst nicht umgesetzt:** Header-Quick-Link „Heute lieferbar“ auf die Same-Day-Seite (Mega-Menü steht erst nach Hover im HTML, kaum Nutzen) und Mega-Menü serverseitig rendern (braucht a11y-Lauf), „Ähnlich, aber günstiger“ (P3). Altdomain-Weiterleitung war bereits umgesetzt.
- **Offen (extern/Inhaber):** neue Produktseiten-Labels muttersprachlich prüfen (v. a. Tschetschenisch: vorerst die vorhandenen Wörter „Бахьанаш“/„ДӀакхачор“/„Бос“); nach dem Deploy Search Console → Seiten „Gefunden – zurzeit nicht indexiert“ beobachten und `/blumenversand-wien`, `/blumen-heute-liefern-wien`, `/en/send-flowers-vienna`, `/en/same-day-flower-delivery-vienna` per URL-Prüfung anmelden; E2E/a11y (`npx playwright test`) für Startseite, PDP, Anlassseite laufen lassen.

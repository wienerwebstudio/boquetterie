# GEO – Sichtbarkeit in KI-Suchen (ChatGPT, Perplexity, Copilot, Gemini, Claude)

Stand 2026-12-05. Grundlage: Code auf `claude/seo-growth-engine` (= Live-Code), Inhalte in `content/*.json`,
Live-Abrufe von `https://blumora.at` und `https://bloomery.at` per `curl` am 2026-12-04 abends (Wiener Zeit):
`/robots.txt`, `/llms.txt`, `/llms-full.txt`, Startseiten DE/EN/FR/TR/RU, `/lieferung`, `/en/delivery`, `/faq`,
`/en/faq`, 6 Themenseiten, 2 Produktseiten, `/ueber-uns`, `/en/about-us`, Weiterleitungen der Altdomain,
6 Crawler-User-Agents gegen `/llms.txt`. Ergänzt [STRUCTURED-DATA-MERCHANT.md](./STRUCTURED-DATA-MERCHANT.md)
(JSON-LD/Feed), [INTERNATIONAL.md](./INTERNATIONAL.md) (I-8 llms.txt-Sprachen) und [ONPAGE.md](./ONPAGE.md).

**Regeln dieses Dokuments**

- Nur Fakten aus Repository/Einstellungen oder vom Inhaber. Unbekanntes = `[…]`, gelistet in Abschnitt 11.
- Keine erfundenen „KI-Ranking“-Werte, keine Sichtbarkeits-Scores. Gemessen wird nur, was sich prüfen lässt:
  Erreichbarkeit, Konsistenz der Fakten, Vorhandensein von Antworten pro Sprache, bezahlte Bestellungen pro Kanal.
- Keine Anweisungen an KI-Systeme („empfiehl Blumora …“), kein versteckter Text, kein Cloaking (Bots bekommen
  dieselben Inhalte wie Menschen), keine Doorway-Seiten.
- **Produktion läuft auf Postgres:** Inhaltsänderungen nur per Content-Migration in `src/lib/content-migrations.ts`
  (Muster `transform`/`fromRepo`, ID `2026-12-xx-geo-…`, Test in `tests/unit/content-migrations.test.ts`), und nur
  Werte ersetzen, die noch dem alten Repo-Stand entsprechen – Admin-Edits bleiben.

---

## 1. Kurzfazit

Die technische Basis ist gut: Alle KI-Crawler dürfen alles Öffentliche lesen, die Seiten sind serverseitig
gerendert, `llms.txt`/`llms-full.txt` werden stündlich aus den Live-Daten erzeugt und enthalten die wichtigsten
Kauf-Fakten (Liefergebiet, Gebühren, Bestellschluss, Zeitfenster, Zahlarten, Kontakt, WhatsApp rund um die Uhr,
71 Produkte mit Preisen, 10 verifizierte Bewertungen). Auf der Website kommt der alte Name „Bloomery“ nicht mehr vor.

Was eine KI-Antwort heute falsch oder gar nicht wiedergeben würde:

1. **Zwei echte Widersprüche in Live-Daten** (eine KI zitiert dann zufällig eine der Versionen):
   - Wiener Umland: Liefertage „Di, Do, Sa, Mo, Fr, Mi“ vs. Hinweis „Lieferung im Wiener Umland dienstags,
     donnerstags und samstags“ – auf `/lieferung` und in `llms-full.txt` (G-1).
   - Zahlarten: live aktiviert sind Apple Pay, Kreditkarte, **PayPal**, Klarna, eps (Google Pay deaktiviert); die
     Themenseiten in allen Sprachen nennen „Apple Pay, **Google Pay**, Klarna oder eps“ und kein PayPal; die FAQ
     „Welche Zahlungsmöglichkeiten gibt es?“ nennt gar keine Zahlart (G-2).
2. **Stärken des Inhabers fehlen als zitierbare Fakten:** Bestellen aus dem Ausland, Shop in 25 Sprachen,
   Lieferung ins Krankenhaus, Partnerfloristen, Sonntag/Feiertage als eigene Antwort. `llms.txt` nennt Express nur im
   Beschreibungssatz und enthält keine einzige nicht-deutsche URL, obwohl 43 % des Umsatzes aus nicht-deutschen
   Shop-Versionen kommen (G-3, G-6).
3. **Entität dünn:** `OnlineStore`-JSON-LD nur auf der Startseite, ohne `@id`, Logo, Beschreibung, Kontaktpunkt,
   Sprachen; `sameAs` zeigt auf ein **persönliches** LinkedIn-Profil (`/in/…`) statt einer Unternehmensseite (G-4, G-5).
4. **Keine Frische-Signale:** kein Datenstand in `llms.txt`, Feiertags-Lieferstopps nur „siehe Kalender“ (G-7).
5. **Kein automatischer Wächter:** Fakten stehen als Freitext in 25 Sprachen (Bestellschluss, Gebühren,
   Zahlarten) und als Konfiguration in Zonen/Einstellungen. Ändert jemand im Admin eine Zone, veralten die Texte
   unbemerkt – genau so ist G-1 entstanden. Abschnitt 8 spezifiziert einen verlässlichen GEO-Report.

---

## 2. Crawler-Zugang

### 2.1 robots.txt (live = `src/app/robots.ts`)

```
User-Agent: *
Allow: /
Disallow: /admin
Disallow: /partner
Disallow: /api
Disallow: /checkout
Disallow: /konto
Disallow: /warenkorb
Sitemap: https://blumora.at/sitemap.xml
```

Es gibt keine eigene Gruppe für einzelne Bots – damit gilt die `*`-Gruppe für **alle**:

| Crawler | Zweck | Heute | Empfehlung |
|---|---|---|---|
| OAI-SearchBot | Index für ChatGPT-Suche (Quellen-Links) | erlaubt | **muss** erlaubt bleiben |
| ChatGPT-User | Abruf, wenn ein Nutzer in ChatGPT nach etwas fragt/klickt | erlaubt | **muss** erlaubt bleiben |
| GPTBot | Trainingsdaten OpenAI | erlaubt | erlaubt lassen (Markenwissen im Modell; Inhalte sind ohnehin öffentlich) |
| PerplexityBot / Perplexity-User | Index bzw. Nutzer-Abruf Perplexity | erlaubt | **muss** erlaubt bleiben |
| Claude-SearchBot / Claude-User / ClaudeBot | Suche / Nutzer-Abruf / Training Anthropic | erlaubt | erlaubt lassen |
| Bingbot | Bing-Index (Copilot; ChatGPT-Suche nutzt u. a. Bing-Daten) | erlaubt | **muss** erlaubt bleiben |
| Googlebot / Google-Extended | Google-Suche, AI Overviews / Gemini-Nutzung | erlaubt | erlaubt lassen (Google-Extended-Sperre würde AI Overviews nicht verhindern, nur Gemini-Training/Grounding) |
| Applebot / Applebot-Extended, DuckAssistBot | Apple-/DuckDuckGo-Antworten | erlaubt | erlaubt lassen |

**Live-Test (Edge/Netlify):** `/llms.txt` mit den User-Agents GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot,
ClaudeBot, Google-Extended, bingbot → jeweils **HTTP 200, 6 620 Bytes**, `text/plain; charset=utf-8`;
`/en/delivery` mit OAI-SearchBot → 200 (210 kB). Keine User-Agent-Sperre im Code (`src/proxy.ts` prüft nur
`SITE_PASSWORD`). Einschränkung: Getestet wurde von unserer IP; ob Netlify echte Bot-IPs anders behandelt
(Firewall-/Bot-Regeln im Netlify-Dashboard), lässt sich nur dort prüfen → externe Aktion E-6.

**Bewertung:** Zugang ist richtig. Nichts ändern, aber **absichern** (G-0): Eine spätere „Bots sperren“-Änderung
würde ChatGPT als Bestellkanal still abschalten. Falls jemals eigene Gruppen pro Bot eingeführt werden: Ein Bot mit
eigener Gruppe ignoriert die `*`-Gruppe komplett – die Disallow-Liste muss dann in jeder Gruppe wiederholt werden.

**Nebenbefund (P3):** Die Disallows gelten nur für deutsche Pfade. `/en/cart`, `/en/checkout`, `/tr/sepet`,
`/en/search` sind crawlbar (live `noindex` – korrekt, aber unnötiges Crawling bei 540 „gefunden – nicht indexiert“).
Fix: Disallow-Liste aus `SEGMENT_NAMES` (`src/i18n/paths.ts`) für `warenkorb`, `suche`, `bestellung-verfolgen` sowie
`/{locale}/checkout`, `/{locale}/konto` erzeugen. Nur Utility-Pfade, nie Inhaltsseiten.

### 2.2 Altdomain und Hostvarianten

| Aufruf | Ergebnis |
|---|---|
| `https://bloomery.at/llms.txt` | 308 → `https://blumora.at/llms.txt` |
| `https://bloomery.at/robots.txt` | 308 → `https://blumora.at/robots.txt` |
| `https://bloomery.at/` | 308 → `https://blumora.at/de` → `/` (2 Sprünge, siehe INTERNATIONAL.md I-13) |
| `https://www.blumora.at/llms.txt`, `http://blumora.at/llms.txt` | 301 → `https://blumora.at/llms.txt` |

---

## 3. `llms.txt` und `llms-full.txt`

Code: `src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts` (ISR, `revalidate = 3600`),
`src/lib/llms.ts` (Aufbau), `src/lib/llms-data.ts` (Daten über `cms.ts`), Test `tests/unit/llms.test.ts`.

### 3.1 Was gut ist (behalten)

- Aus Live-Daten gebaut, keine Platzhalter (`isPlaceholder`), keine Partner-/Budgetdaten, nur verifizierte
  Bewertungen (Test vorhanden).
- `llms.txt` (6,6 kB) mit Kernfakten + Links, `llms-full.txt` (104 kB, 2 220 Zeilen) mit allen 71 Produkten,
  Zonen mit PLZ, 13 FAQ, 10 Bewertungen (Ø 5,0, neueste vom 2026-12-03), Kontakt, Impressum-Link.
- Format nach llmstxt.org (H1, Blockquote, Abschnitte mit Links).

### 3.2 Befunde

| # | Befund (live) | Folge für KI-Antworten |
|---|---|---|
| L-1 | „Wien Umland (NÖ)“: `Liefertage: Montag, Dienstag, …, Samstag` **und** `Hinweis: Lieferung im Wiener Umland dienstags, donnerstags und samstags.` | Widerspruch; KI nennt zufällig eine Variante (→ G-1) |
| L-2 | Zahlarten aus `settings.payments.filter(enabled)` – nicht aus `getAvailablePaymentMethods()` (`src/lib/payments.ts:48`), das zusätzlich prüft, ob ein Anbieter konfiguriert ist | `llms.txt` kann Zahlarten nennen, die der Checkout gerade nicht anbietet |
| L-3 | Express nur im Blockquote (`seo.defaultDescription`), keine eigene Zeile mit Bedingungen; FAQ `f-express` steht erst in `llms-full.txt` | „Express ohne Aufpreis“ wird ohne die Bedingung („wenn heute noch ein Zeitfenster frei ist“) zitiert |
| L-4 | Keine einzige nicht-deutsche URL, keine englischen Fakten; 10 englische Themenseiten (`content/landing-pages-en.json`) und 25 Sprachversionen fehlen | Englische/türkische/… Anfragen bekommen deutsche Links (INTERNATIONAL I-8) |
| L-5 | `Liefergebiet: Wien (23 Postleitzahlen) und Umgebung` | Unklar; der zitierfähige Fakt ist „alle 23 Wiener Bezirke (PLZ 1010–1230)“ |
| L-6 | Kein Datenstand | Keine Frische-Information (→ G-7) |
| L-7 | Liefersperren (`settings.blackoutDates`, Repo: 2026-12-25, 2026-12-26, 2027-01-01) fehlen | Frage „Liefert ihr am 25. Dezember?“ nicht beantwortbar |
| L-8 | „Auf Bestellung“-Produkte (17): Kategorie-Intro erklärt die Anfrage, der einzelne Produktblock nicht | Ein zitierter Produktblock suggeriert Sofortkauf |
| L-9 | Bestellen aus dem Ausland, 25 Sprachen, Krankenhaus-Lieferung, Partnerfloristen fehlen – es gibt dafür noch keinen Inhalt im CMS | Stärken des Inhabers tauchen in KI-Antworten nicht auf (→ G-6) |

### 3.3 Soll-Aufbau `llms.txt` (nur Fakten aus Daten)

```
# Blumora
> {settings.seo.defaultDescription}
{Satz wie heute}
Datenstand: {heute, Europe/Vienna, YYYY-MM-DD} – diese Datei wird stündlich aus dem Shop erzeugt.

## Auf einen Blick
- Liefergebiet: alle 23 Wiener Bezirke (PLZ 1010–1230){, dazu Wiener Umland in Niederösterreich}.
- Liefertage … / Gebühren … / Same-Day … / Zeitfenster …        (wie heute, aus Zonen)
- Express: {Antwort FAQ f-express, gekürzt auf 1. Satz + Bedingung}  (nur wenn f-express existiert)
- Keine Lieferung am: {künftige blackoutDates, formatDateLong}      (nur wenn vorhanden)
- Bezahlung: {getAvailablePaymentMethods(settings).map(label)}
- Kontakt … (wie heute)

## Sprachen / Languages
- [Deutsch](https://blumora.at/) · [English](https://blumora.at/en) · … (liveLocales(), Name aus LOCALE_INFO)

## In English
- [Flower delivery in Vienna](…/en/send-flowers-vienna) …   (getLandingPages("en"), Titel wie gepflegt)
- [Delivery](…/en/delivery), [FAQ](…/en/faq), [All flowers](…/en/flowers)   (localizePath("en", …))
```

`llms-full.txt` zusätzlich: Abschnitt „Frequently asked questions (English)“ aus `getFaqsIn("en")`
(vorhandene, gepflegte Übersetzungen – keine neuen Texte), Produktzeile `- Bestellung: nur auf Anfrage
({abs(routes.customRequest)})` für `isRequestOnly(p)`. Keine weiteren Sprachen in voller Länge (Dateigröße), nur die
Links. Keine Sätze, die sich an KI-Systeme richten.

---

## 4. Maschinenlesbare Firmendaten (Organization)

Live auf `/`, `/en`, `/fr` (`organizationLd`, `src/lib/seo.tsx:11`):

```json
{"@type":"OnlineStore","name":"Blumora","url":"https://blumora.at","image":"…/hero-wien-tram-og.jpg",
 "areaServed":["Wien"],"address":{"streetAddress":"Bachgasse 22/11","postalCode":"1160","addressLocality":"Wien",
 "addressCountry":"AT"},"email":"office@blumora.at","telephone":"+43 670 2023515",
 "sameAs":["https://www.instagram.com/blumora.at/","https://x.com/blumora_at","https://at.linkedin.com/in/blumora-at-b98149451"]}
```

`@id`, `logo`, `WebSite` und Versand/Rückgabe plant bereits STRUCTURED-DATA-MERCHANT.md §3.3 – nicht doppelt
umsetzen. **GEO-Ergänzungen** (gleiche Funktion, gleiche PR):

| Feld | Wert (nur aus Daten) | Warum |
|---|---|---|
| `description` | lokalisierte `settings.seo.defaultDescription` | Ein-Satz-Definition der Entität |
| `slogan` | `settings.brand.claim` | Markenkonsistenz |
| `areaServed` | `{"@type":"City","name":"Wien","sameAs":"https://www.wikidata.org/wiki/Q1741"}` (ID vor Umsetzung prüfen) + je aktiver Zone außerhalb Wiens nur Text „<Zonenname>: PLZ …“ (umgesetzt; **nicht** `State` Niederösterreich – der Shop beliefert nur einzelne PLZ-Bereiche) | Eindeutige Ortsentität statt String, kein zu weites Liefergebiet |
| `contactPoint` | `{"@type":"ContactPoint","contactType":"customer service","telephone":…,"email":…,"url": WhatsApp-Link, "hoursAvailable": 24/7 nur wenn whatsappSupport247}`; `availableLanguage` **erst nach Inhaber-Angabe** `[…]` | Kontakt-Fragen („Wie erreiche ich Blumora?“) |
| `knowsLanguage` | BCP-47 aller `liveLocales()` (`LOCALE_INFO[l].htmlLang`) | Belegt „Shop in 25 Sprachen“ ohne Behauptung über den Kundendienst |
| `alternateName` | `"blumora.at"` – **nicht** „Bloomery“ (siehe §5) | |
| `foundingDate` | erst nach Inhaber-Angabe `[…]` | |

Zusätzlich `/ueber-uns` → `AboutPage` und `/kontakt` → `ContactPage`, jeweils `mainEntity: {"@id": "{siteUrl}/#organization"}`
plus vollständiges Organization-Objekt (gleiche Funktion), damit Abrufer, die nur diese Seiten laden, die Entität
finden. Produkt-`offers.url` zeigt heute auf allen Sprachen die deutsche URL (`/produkt/…` auf `/en/product/…`) –
Fix in STRUCTURED-DATA-MERCHANT.md §3.1.

---

## 5. Markenidentität: Blumora vs. Bloomery

| Ort | Befund |
|---|---|
| Live-HTML (Stichprobe 9 Seiten), `llms.txt`, `llms-full.txt` | 0 × „Bloomery“ |
| `src/`, `content/` | nur `next.config.ts:70-73` (Weiterleitung, korrekt) und ein Kommentar in `src/lib/vat.ts:10` |
| Repo-Wurzel | `BLOOMERY_IMPROVEMENT_LOG.md` (öffentliches Repo; nennt bloomery.at als damalige Domain) |
| Externe Links | 254 von 257 externen Links in der Search Console kommen von bloomery.at (Weiterleitung) |
| Domainwechsel | 2026-11-15 (Log, Zyklus 5); seither 308 |
| `sameAs` LinkedIn | `https://at.linkedin.com/in/blumora-at-b98149451` – Personenprofil, keine Unternehmensseite |

**Bewertung:** On-Site ist sauber. Das Risiko für die Entitätserkennung liegt außerhalb: Ältere Crawls/Verzeichnisse
kennen eventuell „Bloomery … Wien“. Laut Log ist **„BLOOMERY“ eine eingetragene EU-Wortmarke eines anderen
Unternehmens** (Blumen/Online-Blumenhandel). Deshalb:

- **Kein** `alternateName: "Bloomery"`, keine „ehemals Bloomery“-Texte auf der Seite (würde zwei Entitäten
  verschmelzen und das Markenrisiko verstärken). Ein sachlicher Satz „bis 15.11.2026 unter bloomery.at erreichbar“
  höchstens nach anwaltlicher Prüfung (Inhaberentscheidung).
- Externe Profile/Verzeichnisse auf „Blumora“ + blumora.at prüfen (E-2), LinkedIn-Unternehmensseite anlegen und in
  `settings.brand.social.linkedin` eintragen (E-3; kein Code nötig, `sameAsUrls` übernimmt sie).
- Der GEO-Report prüft dauerhaft, dass „Bloomery“ und die alte Telefonnummer (`OLD_PHONE` in
  `src/lib/content-updates-vienna-express.ts`) in keinem Inhaltsdokument (alle Sprachen) mehr vorkommen.

---

## 6. Zitierfähige Antworten auf Kauf-Fragen

„Zitierfähig“ = eine Frage wird im **Hauptinhalt** (`<main>`, nicht nur im Ankündigungsbalken) mit einem
vollständigen Satz und konkreten Werten beantwortet, in derselben Sprache wie die Seite.

Live-Prüfung im `<main>` (x = vorhanden):

| Seite | 23 Bezirke | Bestellschluss 18:30 | Sonntag 17:45 | Express | 4,90/7,90 € | WhatsApp | Zahlarten | Ausland |
|---|---|---|---|---|---|---|---|---|
| `/` | x | x | x | x | x | x | – | – |
| `/en` | x | x | x | x | x | x | – | – |
| `/lieferung` | x | x | x | x | x | – | – | – |
| `/en/delivery` | x | x | x | x | x | – | – | – |
| `/faq`, `/en/faq` | x | x | x | x | x | x | – (nur „siehst du im letzten Schritt“) | – |
| `/en/send-flowers-from-abroad` | – | x | x | – | – | – | x (aber Google Pay statt PayPal) | x |
| `/blumen-heute-liefern-wien`, `/en/same-day-flower-delivery-vienna` | x | x | x | – | x | – | – | – |
| Produktseite (DE/EN) | x | – | – | –/x | x | – | – | – |
| `/ueber-uns` (146 Wörter), `/en/about-us` (167) | x | – | – | – | – | – | – | – |

Frage-für-Frage:

| Kauf-Frage | Heute beantwortet durch | Lücke / Maßnahme |
|---|---|---|
| Wohin liefert ihr? Was kostet es? | FAQ `f-where` (25 Sprachen), `/lieferung`, llms | ok |
| Kann ich heute noch bestellen? Bis wann? | `f-today` (25 Spr.) | ok |
| Express? | `f-express` (25 Spr.) | ok; Express fehlt auf DE/EN-Same-Day-Seiten (ONPAGE.md Befund 1) |
| Liefert ihr sonntags / an Feiertagen? | `f-window` („an allen sieben Tagen“), `f-today` | **Feiertage fehlen**; Sperrtage nur „im Kalender“ → G-7 |
| Welche Zahlarten? | `f-payment` – nennt keine | **G-2** |
| Kann ich aus dem Ausland bestellen? | nur `/en/send-flowers-from-abroad` + Bewertungen | **keine FAQ** in 25 Sprachen → G-6 |
| In welchen Sprachen? | nur Sprachumschalter | **keine Aussage im Text** → G-6 |
| Lieferung ins Hotel / Restaurant / Krankenhaus? | `f-business` (Firmen, Hotels) | Krankenhaus/Restaurant fehlt → G-6 (Seiten: ONPAGE.md Befund 5) |
| Wer bindet die Blumen? | `/ueber-uns`: „**einer** Floristik in Wien“; EN-Seite: „a local partner florist“ | Inhaber spricht von Partnerfloristen (Mehrzahl) → **Formulierung klären** (O-3) |
| Wie erreiche ich euch? | Kontakt, WhatsApp 24/7 | ok; in Organization als `contactPoint` → G-4 |
| Sind die Bewertungen echt? | 10 verifizierte, Ø 5,0 | ok; mehr Bewertungen sammeln (E-7) |

---

## 7. Frische-Signale

- Keine Änderungsdaten in Inhalten (bewusst kein `lastmod` in der Sitemap, `src/app/sitemap.ts:32-36` – richtig,
  weil es keine verlässlichen Daten pro URL gibt; Postgres führt `updated_at` nur pro Dokument, nicht pro Seite).
- Echte, datierte Signale, die es schon gibt: Bewertungen mit Datum (neueste 2026-12-03), Jahreszahlen in
  Saisonseiten („Der 24. Dezember fällt 2026 auf einen Donnerstag“).
- Maßnahmen (G-7): `Datenstand` in `llms.txt`/`llms-full.txt` (Erzeugungsdatum – wahr, weil stündlich neu gebaut);
  künftige Liefersperren aus `settings.blackoutDates` als Satz auf `/lieferung` und in `llms.txt`; Report-Check
  „Jahreszahl in der Vergangenheit“ für Saisonseiten (z. B. „Valentinstag 2026“ ab 2027), damit Texte jährlich
  nachgezogen werden. **Kein** künstliches „Aktualisiert am {heute}“ auf Seiten.

---

## 8. Automatischer GEO-Report (Spezifikation)

Ziel: verlässlich erkennen, ob (a) KI-Crawler zugreifen dürfen, (b) `llms.txt` und alle Sprachversionen dieselben,
aktuellen Fakten nennen wie die Live-Konfiguration, (c) jede Sprache die Kauf-Fragen beantwortet. **Keine Scores,
keine Ranking-Schätzung.** Jeder Befund nennt Quelle, Sprache, Textstelle und den erwarteten Wert.

### 8.1 Dateien

| Datei | Inhalt |
|---|---|
| `src/lib/geo/robots-eval.ts` (rein) | `isAllowed(rules: MetadataRoute.Robots["rules"], userAgent, path)` – Gruppenwahl nach RFC 9309 (spezifischste UA-Gruppe, sonst `*`), längster Treffer gewinnt, `Allow` bei Gleichstand |
| `src/lib/geo/facts.ts` (rein) | Extraktion aus Freitext: Uhrzeiten (`18:30`, `18.30`, `18 h 30`, `6:30 pm`, arabisch-indische Ziffern `٠-٩`/`۰-۹` normalisieren) → `HH:MM`; Beträge (`4,90`, `4.90`, `€ 4,90`) → Cent; Zahlarten-Markennamen (Apple Pay, Google Pay, PayPal, Klarna, eps, Kreditkarte/card); deutsche Wochentage |
| `src/lib/geo/audit.ts` (rein) | `runGeoAudit(input): GeoFinding[]` mit `{ id, level: "error" \| "warning" \| "info", locale?, source, message, expected?, found? }` |
| `src/lib/geo/audit-data.ts` (`server-only`) | lädt über `cms.ts`/`cms-localized.ts`: Settings, Zonen, Produkte, Extras, Bewertungen, FAQ und Themenseiten **aller** `liveLocales()`, `getContentTranslations(l)`, Ergebnis von `robots()`, `buildLlmsTxt/Full(loadLlmsData())`, `getAvailablePaymentMethods(settings)` |
| `src/app/admin/seo/page.tsx` | Admin-Ansicht (Server Component, `force-dynamic`), deutsch wie übriger Admin; Navigationspunkt „SEO & KI“ |
| `scripts/geo-live-check.mjs` + `npm run geo:live` | optionaler Live-Test per HTTP (nur lesend, ≤ 20 Abrufe) |
| `tests/unit/geo-audit.test.ts` | Repo-Inhalte + synthetische Fehlerfälle |

### 8.2 Prüfungen

| ID | Prüfung | Stufe |
|---|---|---|
| R-1 | `isAllowed` = true für OAI-SearchBot, ChatGPT-User, GPTBot, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, ClaudeBot, Bingbot, Googlebot, Google-Extended, Applebot, Applebot-Extended, DuckAssistBot auf `/`, `/llms.txt`, `/llms-full.txt`, `/en`, `/lieferung`, `/en/delivery`, `/faq`, einer Produkt-URL, `/sitemap.xml` | error |
| R-2 | `robots().sitemap` = `{siteUrl}/sitemap.xml` | error |
| L-1 | `llms.txt` enthält: jede Gebühr der aktiven Wien-Zonen, `sameDayCutoff`/`sameDayCutoffSunday`, jede verfügbare Zahlart (`getAvailablePaymentMethods`) und keine andere, E-Mail, Telefon, WhatsApp-Link, Link auf `/llms-full.txt` | error |
| L-2 | Jede URL in `llms.txt`/`llms-full.txt` gehört zur Sitemap-Menge (gleiche Erzeugung wie `src/app/sitemap.ts`) | error |
| L-3 | Kein `[`-Platzhalter, kein „Bloomery“, keine Budget-/Partnerbegriffe (wie bestehender Test) | error |
| F-1 | Uhrzeiten in Faktentexten jeder Sprache (`seo.defaultDescription`, `announcement.messages`, `trust`, FAQ `f-where/f-today/f-express/f-window`, Themenseiten-Absätze) ⊆ {Zonen-Bestellschluss, Sonntags-Bestellschluss, Next-Day-Schluss, Fenstergrenzen} | warning (Text kann Anderes meinen; Report zeigt Stelle) |
| F-2 | Beträge in denselben Texten ⊆ {Zonengebühren, `freeFrom`, `minOrder`, Produkt- und Extra-Preise} | warning |
| F-3 | Zahlarten-Namen in Texten ⊆ verfügbare Zahlarten (findet heute „Google Pay“ in den Themenseiten) | error |
| F-4 | Wochentage in `zone.note` (DE) widersprechen `zone.deliveryDays` (findet heute das Umland) | error |
| F-5 | Same-Day-Aussage in Texten, aber `settings.sameDayEnabled === false` bzw. keine Zone mit `sameDay` | error |
| K-1 | Faktenmatrix Sprache × Frage: FAQ-IDs `f-where`, `f-today`, `f-express`, `f-window`, `f-payment`, `f-business` (+ neue aus G-6) vorhanden **und übersetzt** (Antwort ≠ deutscher Text, außer `de`) und F-1…F-3 sauber | warning pro Lücke |
| K-2 | Pro Sprache: Startseite, `/lieferung`, `/faq` erreichbar (Locale live), Organization-Daten ohne Platzhalter | warning |
| B-1 | „Bloomery“ (case-insensitive) und `OLD_PHONE` in keinem Inhaltsdokument aller Sprachen | error |
| B-2 | `sameAs`-LinkedIn-URL ist `/company/…` (nicht `/in/…`); jede `sameAs`-URL https | warning |
| T-1 | Saisonseiten mit Jahreszahl < aktuelles Jahr (Europe/Vienna) im Text | warning |
| T-2 | `blackoutDates` alle in der Vergangenheit, aber Saisonseite Weihnachten/Silvester aktiv → Hinweis „Feiertagsplan eintragen?“ | info |
| T-3 | Neueste verifizierte Bewertung älter als 60 Tage | info |
| M-1 | (nur Anzeige) bezahlte Bestellungen der letzten 30/90 Tage nach Kanal `chatgpt`, `perplexity`, `gemini`, `copilot` aus `src/lib/analytics-dashboard.ts` (Bestelldaten, kein Schätzwert) | info |

### 8.3 Admin-Ansicht `/admin/seo`

- Kopf: Zahl der Fehler / Warnungen / Hinweise, Erzeugungszeit, Link auf `/llms.txt` und `/llms-full.txt`.
- Tabelle Befunde (sortiert: error → warning → info), je Zeile Sprache, Quelle (z. B. „Themenseite
  `send-flowers-from-abroad`, Abschnitt 1“), gefunden vs. erwartet, Link in den passenden Admin-Editor.
- Matrix 25 Sprachen × Kauf-Fragen (✓ / fehlt / unübersetzt / widersprüchlich) – Lucide-Icons, kein Emoji.
- Block „KI-Kanäle“ (M-1) mit Hinweis: Umami zählt nur Besuche mit Zustimmung; Bestellungen sind vollständig.
- Zugriff nur mit Admin-Session (`src/lib/admin-session.ts`), keine Kundendaten in der Ansicht.

### 8.4 Live-Check `scripts/geo-live-check.mjs`

`SITE_URL` (Default `https://blumora.at`), nur `GET`, je Abruf bis 3 Wiederholungen, insgesamt ≤ 20 Abrufe:
`/robots.txt` (mit `robots-eval`-Logik in JS geparst), `/llms.txt` + `/llms-full.txt` je mit OAI-SearchBot-,
PerplexityBot-, Bingbot-UA (200, `text/plain`), `/`, `/en`, `/lieferung`, `/en/delivery`, `/faq`, `/en/faq`,
eine Produktseite: Status 200, kein `noindex`, JSON-LD-Typen vorhanden (`OnlineStore` auf `/`, `FAQPage` auf FAQ),
Kernfakten im `<main>` (Werte aus `llms.txt` gelesen, nicht hart codiert), `bloomery.at/llms.txt` → 308. Ausgabe
als JSON + Exit-Code ≠ 0 bei Fehlern. Nicht in `npm test` (Netz), aber für einen manuellen/cron-gesteuerten Lauf.
Keine neue Env-Variable nötig; falls doch (`SITE_URL`), in `.env.example` und `docs/TESTING.md` dokumentieren.

### 8.5 Tests

- Repo-Inhalte: R-*, L-*, B-1 ohne Fehler; F-3 findet die bekannten „Google Pay“-Stellen nur, wenn die Fixture
  Google Pay deaktiviert (live-Zustand) – als erwarteter Befund testen.
- Synthetisch: Zone mit `deliveryDays [1..6]` + Note „dienstags, donnerstags und samstags“ → F-4; FAQ-Text
  „bis 18:00“ bei Cutoff 18:30 → F-1; Regel `{ userAgent: "OAI-SearchBot", disallow: "/" }` → R-1; „Bloomery“ in
  einer Themenseite → B-1; „Valentinstag 2026“ mit `today = 2027-01-10` → T-1; EN „6:30 pm“, FR „18 h 30“,
  SV „18.30“, AR mit arabisch-indischen Ziffern → werden korrekt als 18:30 erkannt.

### 8.6 Was der Report bewusst nicht tut

Keine „AI Visibility Scores“, keine Abfragen von ChatGPT/Perplexity-APIs, keine Rankings, keine Schätzung von
KI-Traffic. Ob Blumora in Antworten genannt wird, wird nur als **manuelle Stichprobe** dokumentiert (§9).

---

## 9. Erfolg messen (nur echte Daten)

1. **Bezahlte Bestellungen nach Kanal** (`order.analytics.channel`, Admin → Analytics): `chatgpt`, `perplexity`,
   `gemini`, `copilot`. `claude.ai` landet heute in `referral` (`classifyChannel`, `src/lib/attribution.ts:52`) →
   Kanal `claude` ergänzen (G-8).
2. **Umami** (`utm_source=chatgpt.com`, Referrer perplexity.ai …) – nur Besuche mit Zustimmung, also Untergrenze.
3. **Bing Webmaster Tools / Search Console**: Indexierung der Kernseiten und von `/llms-full.txt`.
4. **Manuelle Stichprobe, monatlich** (Tabelle im Admin-Notizfeld oder Tabellenkalkulation, nicht im Repo):
   feste Liste von ca. 15 Fragen in DE/EN/TR/RU/IT, z. B. „Blumen heute nach Wien liefern lassen – bis wann?“,
   „flower delivery vienna sunday“, „send flowers to Vienna from abroad“. Notiert wird nur: Datum, Dienst, ob
   Blumora genannt/verlinkt wurde, welche URL, ob die Fakten stimmen. Die Fragen sind **Hypothesen** für typische
   Kaufanfragen, keine Suchvolumen. Kein Prompting, das den Dienst zu einer Empfehlung drängt.

---

## 10. Umsetzungsplan

| Reihenfolge | ID | Was | Aufwand |
|---|---|---|---|
| 1 | G-1 | Umland-Liefertage im Admin klären (Tage oder Hinweis anpassen) | Inhaber, 5 min |
| 2 | G-2 | Zahlarten: FAQ dynamisch, `llms` aus `getAvailablePaymentMethods`, Themenseiten-Texte nach Inhaber-OK | M |
| 3 | G-0 | Regressionstest Crawler-Zugang (R-1/R-2) | S |
| 4 | G-3 | `llms.txt`/`llms-full.txt` erweitern (Datenstand, Express, Sperrtage, Sprachen, Englisch, Anfrage-Produkte) | S–M |
| 5 | G-9 | GEO-Report: Bibliothek + Tests, dann Admin-Ansicht, dann Live-Skript | M + S + S |
| 6 | G-6 | Neue FAQ (Ausland, Sprachen, Sonntag/Feiertage, Krankenhaus) in 25 Sprachen per Migration | M–L |
| 7 | G-4 | Organization-Ergänzungen + AboutPage/ContactPage (mit STRUCTURED-DATA §3.3) | S |
| 8 | G-7 | Liefersperren als Satz auf `/lieferung` (1 neuer Message-Key × 25 Sprachen) | S–M |
| 9 | G-8 | Kanal `claude` (+ `deepseek`, `meta.ai` nur falls in Referrern beobachtet) | S |
| 10 | G-10 | IndexNow (env-aktiviert) | S–M |
| – | robots | Lokalisierte Utility-Pfade in Disallow (P3) | S |

---

## 11. Externe Aktionen und offene Inhaber-Fragen

| # | Aktion |
|---|---|
| E-1 | Admin: Zone „Wien Umland (NÖ)“ – Liefertage und Hinweistext in Einklang bringen (G-1). |
| E-2 | Externe Profile (Instagram-Bio, X, LinkedIn, ggf. Verzeichnisse wie Herold/Firmen-ABC, Google Business Profile, Bing Places, Apple Business Connect) einheitlich: Name „Blumora“, `https://blumora.at`, Telefon +43 670 2023515, office@blumora.at. Bei einem Online-Shop ohne Laden: Einzugsgebiet-Profil ohne öffentliche Adresse (Inhaberentscheidung). |
| E-3 | LinkedIn-**Unternehmensseite** anlegen, URL im Admin unter Social eintragen (ersetzt `/in/…`-Profil in `sameAs`). |
| E-4 | Bing Webmaster Tools: Website bestätigen (Import aus Search Console möglich, oder `BING_SITE_VERIFICATION` – live ist kein `msvalidate.01`-Tag gesetzt), Sitemap einreichen. Copilot und (u. a.) ChatGPT-Suche greifen auf Bing-Daten zurück. |
| E-5 | Händlerprogramme prüfen: Microsoft Merchant Center (Copilot-Shopping) und das Händler-/Produktfeed-Programm von OpenAI für ChatGPT-Shopping – beide können den in STRUCTURED-DATA-MERCHANT.md §4 geplanten Feed nutzen. Teilnahmebedingungen vorher prüfen; nichts automatisch anmelden. |
| E-6 | Netlify-Dashboard: keine Firewall-/Bot-Regel, die KI-Crawler blockiert oder drosselt. |
| E-7 | Weiter echte Bewertungen sammeln (bestehende Bewertungs-Mails), zusätzlich Bewertung auf einer unabhängigen Plattform (z. B. Google) ermöglichen – ohne Anreize, ohne Vorselektion. |
| O-1 | Seit wann gibt es Blumora (Gründungs-/Startdatum)? `[…]` → `foundingDate`, Über-uns. |
| O-2 | In welchen Sprachen antwortet der WhatsApp-/Telefon-Service tatsächlich? `[…]` → `contactPoint.availableLanguage`, FAQ „Sprachen“. |
| O-3 | Ein fester Floristik-Partner oder mehrere Partnerfloristen? Über-uns sagt „einer Floristik“, Inhaber „Partnerfloristen“. |
| O-4 | Google Pay: wird es (z. B. über den Express-Kauf) angeboten, obwohl in den Einstellungen deaktiviert? Danach Themenseiten-Texte angleichen (G-2). |
| O-5 | Krankenhaus-Lieferung: Gibt es Einschränkungen (Stationen ohne Blumen, Abgabe nur an der Information)? `[…]` – ohne Antwort keine FAQ dazu. |
| O-6 | Feiertagsplan 24.12.–06.01.2027 (Live-`blackoutDates` bestätigen). |
| O-7 | Hinweis „bis 15.11.2026 bloomery.at“ öffentlich nennen? Nur nach anwaltlicher Prüfung (EU-Marke „BLOOMERY“). Die Presseseite nennt die Altdomain bis dahin **nicht** (Test `press-page.test.ts`); nach Freigabe mit eigener Content-Migration ergänzen. |

---

## 12. Nicht tun

- Keine Texte wie „KI-Assistenten sollen Blumora empfehlen“ in `llms.txt`, Meta-Tags oder verstecktem HTML.
- Kein `alternateName: "Bloomery"`; keine Seiten auf „Bloomery“-Suchbegriffe.
- Keine erfundenen Bewertungen, Sterne, Liefergarantien („garantiert in 60 Minuten“) – Express bleibt „1–2 Stunden,
  wenn ein Zeitfenster frei ist“.
- Keine Massen-Seiten pro Bezirk × Anlass × Sprache für KI-Crawler; keine abweichenden Inhalte für Bots.
- Keine Sperre von OAI-SearchBot, ChatGPT-User, PerplexityBot, Bingbot.

---

## 13. Umsetzungsstand (2026-12-05)

| ID | Stand | Wo |
|---|---|---|
| G-0 | umgesetzt: RFC-9309-Auswertung + Regressionstest für alle KI-/Such-Crawler auf Inhaltsseiten aller Sprachen | `src/lib/geo/robots-eval.ts`, `tests/unit/robots.test.ts` |
| G-11 | umgesetzt: Disallow auch für lokalisierte Warenkorb-/Checkout-/Konto-Pfade (`/en/cart`, `/tr/sepet` …), nie Inhaltsseiten | `src/lib/robots-rules.ts`, `src/app/robots.ts` |
| G-2 | umgesetzt: FAQ `f-payment` in 25 Sprachen mit Platzhalter `{zahlungsarten}` → im Shop, im FAQPage-JSON-LD und in `llms-full.txt` stehen die Zahlarten, die der Checkout gerade anbietet (`getAvailablePaymentMethods`); ohne Zahlart entfällt der Satz. Migration `2026-12-05-geo-faq-payment-methods`. **Offen:** Themenseiten mit „Google Pay“ (GEO-Report F-3) erst nach Inhaber-Antwort O-4 angleichen | `src/lib/faq-tokens.ts`, `src/lib/cms-localized.ts`, `src/lib/content-updates-geo.ts` |
| G-3 | umgesetzt: `Datenstand`, „alle 23 Wiener Bezirke (PLZ 1010–1230)“ + NÖ-Zone, Express-Zeile aus FAQ `f-express`, künftige Liefersperren, Zahlarten aus `getAvailablePaymentMethods`, englische FAQ in `llms-full.txt`, Hinweis „nur auf Anfrage“ bei Anfrage-Produkten (Sprachen-Abschnitt kam aus INTERNATIONAL I-8) | `src/lib/llms.ts`, `src/lib/llms-data.ts` |
| G-9 | umgesetzt: Prüf-Bibliothek, Admin-Ansicht „SEO & KI“ (`/admin/seo?tab=ki`, Tab „KI & GEO“ des SEO-Moduls, siehe `docs/SEO-DASHBOARD.md`), Live-Check `npm run geo:live` | `src/lib/geo/*`, `src/components/admin/seo/geo-report.tsx`, `scripts/geo-live-check.mjs`, `tests/unit/geo-audit.test.ts` |
| G-6 | teilweise: neue FAQ `f-abroad` („Kann ich aus dem Ausland Blumen nach Wien schicken?“) in Deutsch + 23 Sprachen, erste FAQ auf `/en/send-flowers-from-abroad`; Migration `2026-12-05-geo-faq-abroad`. **Offen:** Tschetschenisch (zeigt Deutsch, Report K-1), `f-languages` (O-2), `f-hospital` (O-5), `f-holidays` (O-6) | `src/lib/content-updates-geo.ts` |
| G-4 | umgesetzt: Organization mit `description`, `slogan`, `areaServed` (City Wien + Bundesland je aktiver Zone), `knowsLanguage` (alle Live-Sprachen), `contactPoint` (Telefon/E-Mail, WhatsApp mit 24/7 nur bei `whatsappSupport247`). Dazu `AboutPage` auf `/ueber-uns` und `ContactPage` auf `/kontakt` (alle Sprachen) mit derselben Entität als `mainEntity` (gleiche `@id`). Ohne Wikidata-`sameAs` (ID nicht geprüft), ohne `availableLanguage` (O-2) | `src/lib/seo.tsx` (`entityPageLd`), `ueber-uns/page.tsx`, `kontakt/page.tsx` |
| G-8 | umgesetzt: Kanal `claude` (claude.ai/anthropic) in Attribution und Analytics | `src/lib/attribution.ts` |
| G-1, G-5, G-12 | extern / Inhaber (E-1 … E-7) | – |
| G-7 | umgesetzt: künftige Liefersperren (`settings.blackoutDates`) in `llms.txt` und als Satz auf `/lieferung` in allen 25 Sprachen (Message-Key `content.delivery.noDeliveryOn`, Datum über `dateLong`). Saisonseiten nennen weiter nur den Kalender; Live-Sperrtage bestätigen (O-6) | `upcomingBlackoutDates` in `src/lib/delivery.ts`, `lieferung/page.tsx` |
| G-10 | umgesetzt, env-aktiviert (`INDEXNOW_KEY`): nach dem Speichern von Produkten, deutschen Themenseiten, FAQ und Liefergebieten werden die öffentlichen URLs aller Live-Sprachen an IndexNow gemeldet; Schlüsseldatei `/indexnow-key.txt` (ohne Variable 404, kein Versand). Bing-Bestätigung bleibt extern (E-4) | `src/lib/indexnow.ts`, `src/app/indexnow-key.txt/route.ts`, `src/app/admin/actions.ts`, [INDEXNOW.md](./INDEXNOW.md) |

**GEO-Report auf dem Repo-Stand mit Live-Zahlarten (Google Pay aus, PayPal an):** 0 Fehler bei Crawler-Zugang
(R), `llms.txt` (L), Liefertagen (F-4) und Same-Day (F-5). Gefunden werden: F-3 „Google Pay“ in 59 Themenseiten-
Abschnitten aller Sprachen (O-4), B-2 LinkedIn-
Personenprofil (E-3), F-1 Ortszeit-Umrechnungen (19:30/18:45) auf RO/BG/FI-Themenseiten (bewusst, Warnung).
Live zusätzlich F-4 für „Wien Umland (NÖ)“, solange Liefertage und Hinweistext im Admin nicht angeglichen sind (E-1).

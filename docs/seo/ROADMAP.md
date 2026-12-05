# SEO-Roadmap Blumora (Stand 2026-12-05)

Ziel: **schnellstes nachhaltiges Wachstum profitabler organischer Bestellungen** über alle relevanten
Suchanfragen und Sprachen – nicht die Zahl indexierter URLs.

- **P0** – bremst viele Keywords gleichzeitig, Quick Win (Position 8–30) oder Saisonfrist in ≤ 6 Wochen.
- **P1** – Kern-Umsatzthema mit echtem Vorteil (Express, Sonntag, Sprachen), mit vertretbarem Aufwand.
- **P2** – relevant, aber weniger Umsatz oder mehr Aufwand.
- **P3** – Long Tail, später oder nur bei Bedarf.

Status: **erledigt (Repo)** = im Branch `claude/seo-growth-engine` umgesetzt und getestet, **aber noch nicht
deployt**. **offen (extern)** = Aufgabe der Inhaber außerhalb des Codes, Details in
[EXTERNE-MASSNAHMEN.md](./EXTERNE-MASSNAHMEN.md). **offen (Repo)** = Code-/Inhaltsarbeit, noch nicht gemacht.
**Entscheidung** = wartet auf eine Inhaber-Entscheidung. Einzelheiten zu jeder erledigten Zeile:
[AENDERUNGEN.md](./AENDERUNGEN.md).

## P0

| # | Maßnahme | Status | Wo |
|---|---|---|---|
| 1 | **Baseline aus Search Console exportieren, bevor deployt wird** (sonst ist die Wirkung nicht messbar) | offen (extern) | EXTERNE-MASSNAHMEN §1 |
| 2 | Branch deployen, Migrationen und Live-Verhalten prüfen | offen (extern) | EXTERNE-MASSNAHMEN §2, TESTBERICHT §4 |
| 3 | Sitemap-Index nach Sprache/Typ, alle 234 fremdsprachigen Themenseiten enthalten (TSEO-01/06, I-1) | erledigt (Repo) | AENDERUNGEN 1.1 |
| 4 | Listen-/Anlassseiten: H1 und Produkte im ersten HTML (TSEO-03) | erledigt (Repo) | 1.2 |
| 5 | bloomery.at → blumora.at in einem 301, Slash-Duplikate 308 (TSEO-04/09, OP-03) | erledigt (Repo) | 1.3 |
| 6 | Adressänderung bloomery.at → blumora.at in Search Console | offen (extern, nach Deploy) | EXTERNE §3 |
| 7 | Themenseiten aus der Verwaisung holen: Startseite, `/lieferung`, Anlass-, Kategorie-, Produktseiten verlinken (TSEO-02, IL-1/3/4/5) | erledigt (Repo) | 6.1–6.3 |
| 8 | JSON-LD-URLs je Sprache (TSEO-05, I-2), utm/gclid ohne noindex (TSEO-08) | erledigt (Repo) | 1.4, 1.5 |
| 9 | Qualitäts-Gate für Indexierbarkeit, dünne Listings raus aus Index und Sitemap (SEO-PSEO-01) | erledigt (Repo) | 4.1 |
| 10 | Produktfilter je Suchabsicht, dünne Hochzeits-/Geburtsseiten repariert (SEO-PSEO-03) | erledigt (Repo), Rest offen (s. P2) | 4.2, 4.3 |
| 11 | Express 1–2 h und Sonntag auf DE/EN-Themenseiten (ONP-01/07/08) | erledigt (Repo) | 5.1 |
| 12 | Englischer Cluster „flower delivery vienna“ (24–35): Startseiten-Title mit Keyword, eigene Rolle für `/en/send-flowers-vienna` (I-3, I-4) | erledigt (Repo) | 3.2, 3.3 |
| 13 | hreflang zwischen gleichwertigen Themenseiten verschiedener Sprachen (I-1 Teil 3, TSEO-11) | erledigt (Repo); **Entscheidung** zur Bestätigung | 3.1 |
| 14 | Produkt-Markup für Händlereinträge (Offer/ProductGroup, `?groesse`) und Merchant-Feed (SD-01/02/04/07) | erledigt (Repo) | 2.1, 2.2, 2.6 |
| 15 | Merchant Center einrichten, Versandoption wählen | offen (extern) + **Entscheidung** | EXTERNE §4 |
| 16 | Outreach rechtssicher (Pflichtfeld Rechtsgrundlage, Versandsperre) (OP-01) | erledigt (Repo); Rechtsprüfung offen (extern) | 8 |
| 17 | Google Business Profile als Service-Area-Business (OP-02) | offen (extern) | EXTERNE §5 |
| 18 | SEO-Modul im Admin (CSV-Import, API-Sync, Score, Aufgaben, Umsatz) | erledigt (Repo) | 9 |
| 19 | Search-Console-API-Zugang einrichten; Google-Ads-Auto-Tagging prüfen | offen (extern) | EXTERNE §3, §9 |
| 20 | „blumenabo wien“ (Position 13,8): Abo-Seite ist noindex und abgeschaltet | **Entscheidung** | EXTERNE §8 |

## P1

| # | Maßnahme | Status | Wo |
|---|---|---|---|
| 21 | Neue Themenseiten Krankenhaus DE/EN, Hotel/Restaurant DE (SEO-PSEO-08, KW-08/11) | erledigt (Repo) | 4.4 |
| 22 | Eine Rolle pro URL: `/`, `/blumenversand-wien`, `/lieferung`, `/en/delivery` (ONP-03, KW-09) | erledigt (Repo) | 5.2 |
| 23 | Zu lange Titles gekürzt (DE/EN) (ONP-06), doppelte Marke entfernt (I-5) | erledigt (Repo) | 5.3, 3.4 |
| 24 | TrustBar + WhatsApp auf allen Themenseiten (ONP-05) | erledigt (Repo) | 5.4 |
| 25 | Hero-Fakt „ganz Wien“ wieder sichtbar (ONP-09) | erledigt (Repo) | 5.5 |
| 26 | Crawlbare Sprachlinks im Footer (I-7), Sprachen in llms.txt (I-8) | erledigt (Repo) | 3.5, 3.6 |
| 27 | Hub- und Same-Day-Seite jeder Sprache von allen Themenseiten verlinkt (IL-5) | erledigt (Repo) | 6.2 |
| 28 | Zahlarten-FAQ aus Checkout, FAQ „aus dem Ausland“, llms.txt-Fakten (G-2/G-3/G-6) | erledigt (Repo); G-6 teilweise | 7 |
| 29 | AboutPage/ContactPage-Entität (G-4), Liefersperren sichtbar (G-7) | erledigt (Repo) | 7 |
| 30 | Presseseite `/presse` (OP-08), Bewertungs-Links ohne Gating (OP-05) | erledigt (Repo) | 8 |
| 31 | Kannibalisierung mit Tageswechsel im SEO-Modul (SEO-ADM-7) | erledigt (Repo) | 9 |
| 32 | Indexierung der Kernseiten beantragen (DE 5, EN 10, je Sprache Liefer-/Ausland-Seite) | offen (extern, nach Deploy) | EXTERNE §3 |
| 33 | Valentinstag 2027 (So, 14.02.): Seiten bis Mitte Jänner indexiert und verlinkt (Saisonfenster ab 20.01.) | Repo erledigt (Saison-Link-Logik); Kontrolle offen (extern) | WACHSTUMSPLAN |
| 34 | Bing Webmaster Tools, Bing Places (GBP-Import), Apple Business Connect (OP-04, E-4) | offen (extern) | EXTERNE §5 |
| 35 | Kern-Verzeichnisse Herold, WKO Firmen A-Z, Trustpilot mit identischen Daten (OP-06) | offen (extern) | EXTERNE §5 |
| 36 | Bewertungs-Links in den Einstellungen eintragen, echte Bewertungen sammeln (OP-05, E-7) | offen (extern) | EXTERNE §6 |
| 37 | Aufnahme in Wiener Ratgeberlisten, Digital PR, Communitymedien (OP-07/09/10) | offen (extern, nach Rechtsprüfung und Fakten-Freigabe) | EXTERNE §7 |
| 38 | Neue fremdsprachige Titles/Descriptions und Produkt-Labels muttersprachlich gegenlesen | offen (extern) | EXTERNE §6 |
| 39 | Kundenbewertungen in Fremdsprachen übersetzen, als Übersetzung kennzeichnen (I-9) | offen (extern, Admin) | EXTERNE §6 |
| 40 | Widersprüchliche Liefertage der Zone „Wien Umland (NÖ)“ angleichen (G-1/E-1) | offen (extern, Admin) | EXTERNE §6 |
| 41 | Google Pay auf Themenseiten angleichen (G-2 Schritt 4) | **Entscheidung** (O-4) | EXTERNE §8 |

## P2

| # | Maßnahme | Status | Grund / Wo |
|---|---|---|---|
| 42 | Vorladen unter dem Hero entfernt (TSEO-12 Teil) | erledigt (Repo) | 1.6 |
| 43 | Rechtstexte Fremdsprachen mit eigenem Canonical (I-10) | erledigt (Repo) | 3.7 |
| 44 | IndexNow (G-10) | erledigt (Repo); `INDEXNOW_KEY` setzen offen (extern) | 7 |
| 45 | Outreach-Startvorlagen (OP-11) | erledigt (Repo); im Admin einmal ergänzen und `[…]` füllen (extern) | 8 |
| 46 | Breadcrumbs mit Startseite (SD-03), Gegenstück-Links, Farbvarianten, gleichmäßigere Empfehlungen (IL-6/7) | erledigt (Repo) | 2.8, 6.2 |
| 47 | `lastmod` in der Sitemap über `updatedAt` (TSEO-07) | offen (Repo) | berührt Admin-Speicherpfade für 4 Sammlungen; Builder ist vorbereitet |
| 48 | DE-Kannibalisierung weiterer Paare, z. B. `/blumen/advent` vs. `/adventskranz-liefern-wien` (TSEO-10) | offen (Repo), erst mit Daten Seite × Suchanfrage | KEYWORD-MAPPING |
| 49 | Lieferseiten-Titles der übrigen Sprachen (I-4) | offen (Repo), erst mit Search-Console-Daten | INTERNATIONAL §4 |
| 50 | ISR/PPR und Paginierung von `/blumen` (TSEO-13) | offen (Repo) | Architektur, braucht Messungen |
| 51 | Restliche gleiche Produktraster (z. B. Freundin = Rosen, Vatertag = Ostern) (SEO-PSEO-03 Rest) | offen (Repo/Admin), Text- oder Inhaber-Entscheidungen | Ratchet-Baseline |
| 52 | Regel „Weiße Blumen“ / `elegant-weiss`, „Gratis-Lieferung“, „Blumen für Männer“ (SEO-PSEO-07 Rest) | **Entscheidung** (ist `colors[0]` die Hauptfarbe?) | INDEXIERBARKEIT |
| 53 | Lieferfakten aus Daten statt Fließtext, `DeliverySummary` (SEO-PSEO-05) | offen (Repo) | größere UI-Arbeit |
| 54 | Bezirkstabelle auf `/lieferung` (SEO-PSEO-09), Trauer-Einleitungen (SEO-PSEO-10) | offen (Repo), braucht Inhaber-Fakten | |
| 55 | ONP-11 (strukturierter Inhaltsblock, Aufwand M) | offen (Repo) | ONPAGE |
| 56 | Neue FAQs `f-sunday`, `f-languages`, `f-hospital`, `f-holidays` (ONP-07, G-6) | offen; braucht Fakten (O-2, O-5, O-6) und geprüfte Übersetzungen | GEO, ONPAGE |
| 57 | Header-Schnelllink und serverseitiges Mega-Menü (IL-9 Rest) | offen (Repo), braucht a11y-Lauf | INTERNAL-LINKING |
| 58 | x-default auf Englisch statt Deutsch (I-6) | **Entscheidung** | INTERNATIONAL |
| 59 | Hotel-Concierge-, Eventlocation-, Hochzeitsplaner-Programm (OP-12); LinkedIn-Unternehmensseite, Pinterest, Facebook (OP-13, E-3) | offen (extern) | OFFPAGE |
| 60 | Rückgabe-Regel für Topfpflanzen, danach Offer-Override für `pflanzen` (SD-06 Rest) | **Entscheidung** | MERCHANT-CENTER §4.3 |
| 61 | Microsoft Merchant Center, Händlerprogramm für ChatGPT-Shopping prüfen (E-5) | offen (extern) | GEO §11 |

## P3

| # | Maßnahme | Status | Grund |
|---|---|---|---|
| 62 | Partner-Badge (OP-15) | erledigt (Repo) | 8 |
| 63 | Client-JS der Produktseite (~269 KB Brotli) senken (TSEO-14) | offen (Repo) | braucht Bundle-Analyse und Build |
| 64 | noindex für `/bestellung-verfolgen`, `/erinnerung`, `/anfrage` in Fremdsprachen (TSEO-15), Widerrufsformular (I-11) | bewusst offen | ohne Daten spekulativ; keine willkürlichen noindex |
| 65 | Übersetzte Kategorie-/Anlass-/Produkt-Slugs (TSEO-17, I-12) | bewusst nicht jetzt | > 1.000 URLs mit 301 nötig; erst Daten aus der aufgeteilten Sitemap |
| 66 | Hero-Alt-Texte als Feld (ONP-13), Gerbera-Filter (SEO-PSEO-11), „günstigere Alternativen“ (IL-7 optional) | offen (Repo) | geringer Nutzen jetzt |
| 67 | Grätzl-Netzwerk Ottakring (OP-16) | offen (extern) | Umsatz/Bekanntheit, kaum SEO |
| 68 | Wikidata-`sameAs`, `foundingDate`, `availableLanguage` (G-4 Rest) | offen; braucht Fakten (O-1, O-2) | |

## Bewusst nicht geplant

- Keine Bezirks-, Stadtteil-, Farb-, Größen- oder Budget-Massenseiten (Doorway-Risiko, zu wenige Produkte).
- Keine Footer-Linkfarmen, keine Keyword-Anker in Partner-Links, kein Linkkauf.
- Keine neuen FAQPage-Ausgaben für Rich Results (Google zeigt sie seit 2026-05-07 nicht mehr).
- Keine erfundenen Fakten, Bewertungen, Suchvolumen oder Liefergarantien. Platzhalter bleiben `[…]`.

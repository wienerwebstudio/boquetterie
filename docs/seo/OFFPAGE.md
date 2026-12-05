# Off-Page-SEO & Digital PR – Blumora (Stand 2026-12-05)

> Analyse-Dokument. **Nichts davon wurde versendet, gepostet oder eingereicht.** Alle Kontaktlisten
> stehen in [`OUTREACH-LISTEN.md`](./OUTREACH-LISTEN.md). Das bestehende Outreach-Tool
> (`src/lib/outreach/*`, [`docs/OUTREACH.md`](../OUTREACH.md)) wird genutzt und erweitert, nicht ersetzt.
> Verwandte Dokumente: [`INTERNATIONAL.md`](./INTERNATIONAL.md) (I-13 Altdomain),
> [`INTERNAL-LINKING.md`](./INTERNAL-LINKING.md) (§1.8), [`WETTBEWERB.md`](./WETTBEWERB.md),
> [`STRUCTURED-DATA-MERCHANT.md`](./STRUCTURED-DATA-MERCHANT.md).

## 1. Kurzfazit

1. **Blumora hat praktisch kein externes Linkprofil.** 254 der 257 „externen Links“ in Search Console
   sind die eigene Altdomain bloomery.at (Weiterleitungen, siehe §3). Unabhängige Erwähnungen: drei
   Links. Die Rankings (Ø-Position 24–76 für die generischen Kernanfragen, 13,8 nur für das weniger
   umkämpfte „blumenabo wien“) passen zu einer Seite, die nur über On-Page-Relevanz rankt.
2. **Der schnellste nachhaltige Hebel ist nicht Linkaufbau, sondern Entität + lokale Profile + Bewertungen:**
   Google Business Profile als Service-Area-Business, Bing Places (Import aus Google), Apple Business
   Connect, Herold/WKO-Eintrag, Trustpilot-Profil, echte Bewertungen nach jeder Lieferung. Das stärkt
   lokale Treffer (Kartenpaket bei „blumen wien“, „flower delivery vienna“), Markenvertrauen und die
   Quellen, aus denen KI-Assistenten (ChatGPT-Traffic ist belegt) Anbieter nennen.
3. **Digital PR mit echten Aufhängern** statt gekaufter Links: (a) Startup-Story „Wiener Blumenversand
   in 25 Sprachen, Bestellungen über ChatGPT“ (nur mit Freigabe des Inhabers), (b) Aufnahme in
   bestehende Ratgeberlisten (herold.at-Blog, vienna.at, 1000things, ganz-wien.at), (c) Communitymedien
   in BKS, Türkisch, Polnisch (passt zu 43 % Umsatz aus nicht-deutschen Shopversionen), (d) Expat-
   Netzwerke.
4. **Rechtliches Stoppschild vor jeder Outreach-Mail:** Nach § 174 TKG 2021 braucht Werbe-E-Mail in
   Österreich grundsätzlich **vorherige Einwilligung – auch im B2B** (WKO), Strafrahmen bis 50.000 €;
   zusätzlich ist die RTR-ECG-Liste zu beachten. Das bestehende Outreach-Tool versendet Kaltakquise-
   Mails an Hotels/Büros/Restaurants. **Vor dem ersten Versand rechtlich prüfen lassen** und das Tool um
   eine Rechtsgrundlage je Kontakt ergänzen (§4, OP-01).
5. **Altdomain-Weiterleitung ist im Repo reparierbar** (Widerspruch zu INTERNATIONAL.md I-13 „Kein
   Repo-Fix möglich“): bloomery.at wird vom selben Next.js-Deployment ausgeliefert; die Kette entsteht,
   weil `src/proxy.ts` auf interne Pfade umschreibt, bevor die Host-Weiterleitung in `next.config.ts`
   greift (INTERNAL-LINKING.md §1.8). Fix: Host-Weiterleitung im Proxy, ein Sprung, **301** (der
   Google-Adressänderungs-Assistent nennt ausdrücklich 301).

## 2. Ausgangslage – Belege

| Thema | Beleg | Quelle |
|---|---|---|
| Search Console (03.12.2026) | 2.646 entdeckte Sitemap-URLs, 1.899 indexiert, 753 nicht indexiert (540 „gefunden – nicht indexiert“), 3.080 Impressionen, 88 Klicks, 257 externe Links, davon 254 von bloomery.at | Inhaber |
| Positionen | „flower delivery vienna austria“ 24,4 · „flowers delivery vienna“ 31,6 · „flower delivery vienna“ 35,1 · „same day flower delivery vienna“ 40,5 · „blumen bestellen wien“ 58,6 · „blumenversand wien“ 66,3 · „blumen online bestellen wien“ 76,2 · „blumenabo wien“ 13,8 | Inhaber |
| Altdomain | `https://bloomery.at/` → **308** `https://blumora.at/de` (→ 308 `/`); `https://bloomery.at/blumen/trauer` → **308** `https://blumora.at/de/blumen/trauer`; `https://bloomery.at/en/flowers` → **308** `https://blumora.at/en/blumen` (→ 308 `/en/flowers`) | WebFetch-Abrufe 2026-12-05 (Location-Header); Code `next.config.ts:70-79`, `src/proxy.ts`, `src/i18n/paths.ts:89-111` |
| Marken-Fußabdruck im Web | Web-Suche nach „blumora.at“ / „Blumora Wien“: einziger Treffer ist das LinkedIn-**Personen**profil `at.linkedin.com/in/blumora-at-…` (1 Follower). Kein Herold-, WKO-, Trustpilot- oder Presse-Treffer. Ähnlich klingender Fremdbetrieb „Bloomera“ bei Herold → Verwechslungsgefahr. | WebSearch 2026-12-05 (US-Index, nur Hinweis) |
| Profile in den Einstellungen | Instagram `instagram.com/blumora.at`, X `x.com/blumora_at`, LinkedIn (Personenprofil), WhatsApp; Facebook/Pinterest/TikTok leer | `content/settings.json` → `brand.social` (fließt in `sameAs`, `src/lib/social.ts`) |
| NAP-Daten | Name „Blumora“, Bachgasse 22/11, 1160 Wien, +43 670 2023515, office@blumora.at; `openingHours` leer | `content/settings.json` → `brand` |
| Bewertungen | `content/reviews.json` leer; eigenes Bewertungssystem (`/bewertung`, Bewertungs-Mails) vorhanden; Klick-Tracking für Trustpilot/Google vorbereitet (`src/components/analytics/event-props.ts:65-79`), aber **kein** Link zu Google/Trustpilot im Shop | Repo |
| Presse | keine Presseseite, kein Pressekit; „Über uns“ ohne Gründungsgeschichte, Team, Adresse | Repo + Live-Abruf `/ueber-uns` |
| Wettbewerb | MO Blumen dominiert EN-Ratgeber-Suchen (Eigeninhalte); Floramor/MO Blumen mit Trustpilot-Profilen; redaktionelle Listen (herold.at-Blog, vienna.at, 1000things, Falter) nennen nur Ladengeschäfte | WebSearch, `WETTBEWERB.md` |

**Grenzen:** Die Web-Suche läuft über einen US-Index; Treffer sind Hinweise, keine Rankings für
Österreich. Keine Backlink-Datenbank (Ahrefs/Semrush) verfügbar – Linkzahlen nur aus Search Console.
`curl` auf blumora.at/bloomery.at wurde vom Proxy dieser Umgebung abgebrochen; Weiterleitungen wurden
per WebFetch (zeigt Status + Location bei Host-Wechsel) geprüft.

## 3. Was „254 von 257 Links kommen von bloomery.at“ bedeutet

- Search Console zählt bei einem Domainumzug die **weitergeleiteten URLs der Altdomain als „verweisende
  Seiten“**. bloomery.at taucht deshalb als „Top-Website mit Links“ auf. Das sind **keine redaktionellen
  Backlinks**, sondern Blumoras eigene Vergangenheit.
- **Was davon Wert hat:** nur die Links, die *ins* alte bloomery.at zeigten (falls es welche gab). Ihre
  Signale werden über die permanente Weiterleitung weitergereicht – deshalb muss die Weiterleitung
  **dauerhaft** bleiben (Google: mindestens 180 Tage, besser unbefristet) und die Domain verlängert werden.
- **Was das für die Strategie heißt:** Blumora startet faktisch bei null externer Autorität. Für
  umkämpfte generische Anfragen („blumenversand wien“, „flower delivery vienna“) konkurriert der Shop mit
  Anbietern, die seit Jahren Erwähnungen, Bewertungen und Profile sammeln. Jede **echte, thematisch
  passende Erwähnung aus Wien** (Ratgeberliste, Bezirksmedium, Expat-Seite, Verzeichnis mit Prüfung) ist
  daher überproportional wertvoll – Masse ist es nicht.
- **Zu prüfen (extern):** Search Console → Links → „Top-Websites mit Links“ und „Top-verlinkte Seiten“
  exportieren; die drei Nicht-bloomery-Links identifizieren. Falls eine Property für bloomery.at
  existiert: dort die *externen* Links der Altdomain ansehen (das sind die eigentlich vererbten Signale).

### Altdomain sauber umziehen (OP-03)

> **Stand 2026-12-05:** Schritt 1 ist im Repo umgesetzt (`src/lib/legacy-host.ts`, aufgerufen ganz am Anfang
> von `src/proxy.ts`, 301; Test `tests/unit/legacy-host.test.ts`). Wirkt nach dem nächsten Deploy; offen
> sind die externen Schritte 2–4.

1. **Repo:** Host-Weiterleitung `(www.)bloomery.at` in `src/proxy.ts` **vor** `resolvePublicPath` prüfen
   und mit **301** direkt auf `https://blumora.at{pathname}{search}` leiten (`/api/*` ausnehmen, wie heute).
   Die Regel in `next.config.ts:73-76` kann bleiben (greift lokal/`next start`), oder auf `statusCode: 301`
   umgestellt werden. Unit-Test für `bloomery.at/`, `/blumen/trauer`, `/en/flowers`, `/api/...`.
   Ergebnis: ein Sprung, kanonisches Ziel, kein `/de`, keine Segment-Rückübersetzung.
2. **Extern:** Domain-Property `bloomery.at` in Search Console bestätigen (gleiches Google-Konto), dann
   **Adressänderung** (Einstellungen → Adressänderung) auf blumora.at melden. Der Assistent verlangt laut
   Google-Hilfe eine 301 auf der Startseite – daher Schritt 1 zuerst.
3. bloomery.at-Registrierung verlängern (mehrjährig), nie freigeben.

## 4. Rechtsrahmen für Outreach (vor jedem Versand lesen)

> Keine Rechtsberatung – bitte von WKO-Rechtsservice oder Anwalt bestätigen lassen.

- **§ 174 TKG 2021:** Elektronische Post zu Zwecken der Direktwerbung bedarf der **vorherigen
  Einwilligung** des Empfängers. Laut WKO gilt das **für B2B und B2C gleichermaßen**. Ausnahme nur für
  eigene Kund:innen (Adresse aus einem Verkauf, ähnliche eigene Produkte, Abmeldemöglichkeit, kein
  Widerspruch). Strafrahmen laut WKO bis 50.000 €.
  Quellen: <https://www.wko.at/oe/dsgvo4kmu/datenschutz-direktwerbung>,
  <https://www.wko.at/internetrecht/checklistetkg.pdf>,
  <https://www.ris.bka.gv.at/eli/bgbl/i/2021/190/P174/NOR40238632>.
- **ECG-Liste (RTR):** Empfänger auf der Liste dürfen nicht beworben werden; der Absender muss sie
  beachten.
- **Folge für Blumora:**
  - Angebote an Hotels, Büros, Restaurants, Eventlocations, Hochzeitsplaner = Direktwerbung →
    **nicht kalt per E-Mail**. Wege: persönlicher Besuch (Concierge-Desk), Brief, Gespräch bei
    Netzwerk-Events (z. B. WKO-Stammtisch Ottakring), oder vorher Einwilligung einholen.
    Ob Telefon-Kaltakquise zulässig ist, ebenfalls prüfen lassen (§ 174 nennt auch Anrufe).
  - **Presse-Anfragen** an Redaktionen (Themenvorschlag, keine Produktwerbung) und **Korrektur-/
    Aufnahmebitten** an Ratgeberseiten sind keine klassische Werbung – Einschätzung trotzdem bestätigen
    lassen; sachlich, ohne Rabatt-/Verkaufsangebot formulieren.
  - Partneranfragen an Floristiken (Blumora will *einkaufen*) sind voraussichtlich unkritischer –
    ebenfalls bestätigen.
- **Repo (OP-01):** Outreach-Kontakt bekommt ein Pflichtfeld „Rechtsgrundlage“ (`einwilligung`,
  `bestandskunde`, `presse-themenvorschlag`, `einkauf-partneranfrage`) + Datum/Notiz der Einwilligung;
  Senden ohne Rechtsgrundlage wird blockiert; Hinweis „ECG-Liste geprüft am …“. Doku in
  `docs/OUTREACH.md`.

## 5. Prioritäten

> **Umsetzungsstand im Repo (2026-12-05):** OP-01 (Rechtsgrundlage im Outreach-Tool, Versandsperre,
> Platzhalter-Sperre – `src/lib/outreach/legal.ts`, docs/OUTREACH.md „Rechtliches“), OP-03 (Altdomain,
> `src/lib/legacy-host.ts`), OP-05 (Einstellung `reviewLinks`, Anzeige nach eigener Bewertung und in der
> Bewertungs-Mail für alle – `src/lib/review-links.ts`), OP-08 (Presseseite `/presse`, `/en/press`,
> Migration `2026-12-05-seo-press-page`), OP-11 (Kategorien Presse/Community/Hochzeit/Event; Entwürfe
> V1–V7 als Startvorlagen mit `[…]`-Sperre, Admin-Aktion „fehlende Startvorlagen ergänzen“), OP-15
> (Badge `public/images/brand/partner-badge.svg`, Snippet in docs/PARTNER-PORTAL.md), Presseseite in
> `/llms.txt`. Nicht umgesetzt: Kategorie `verzeichnis` (Verzeichnisse werden selbst eingetragen, nicht
> angeschrieben), OP-14 (Bezirksübersicht gibt es als Zonenkarten auf `/lieferung`; Guide-Ausbau braucht
> Übersetzungen). Alle externen Schritte bleiben offen.

| ID | Prio | Maßnahme | Art | Aufwand | Erwartete Wirkung |
|---|---|---|---|---|---|
| OP-01 | P0 | Outreach rechtssicher machen (Einwilligung/ECG, Tool-Feld) | Repo + extern (Rechtsprüfung) | M | verhindert Strafen/Abmahnungen; Voraussetzung für alles Weitere |
| OP-02 | P0 | Google Business Profile als Service-Area-Business | extern | M | Kartenpaket/Local Finder für „blumen wien“, „florist vienna“, Markenpanel, Bewertungen |
| OP-03 | P0 | Altdomain: 1 Sprung + 301 + Adressänderung | Repo + extern | S | vererbte Signale vollständig, saubere Konsolidierung |
| OP-04 | P1 | Bing Places (Import aus GBP), Apple Business Connect | extern | S | Bing/Copilot/ChatGPT-Suche, Apple Karten/Siri |
| OP-05 | P1 | Bewertungs-Flywheel: Google + Trustpilot (ohne Gating) | Repo + extern | M | Sterne im Profil, Vertrauen, Erwähnungen in KI-Antworten |
| OP-06 | P1 | Kern-Verzeichnisse: Herold, WKO Firmen A-Z, Trustpilot; FirmenABC nur Gratis-Basis | extern | S | Entitäts-Konsistenz (NAP), lokale Zitate |
| OP-07 | P1 | Aufnahme in bestehende Ratgeberlisten (herold.at-Blog, vienna.at, 1000things, ganz-wien.at, Falter) | extern | M | thematisch perfekte Wiener Links + KI-Quellen |
| OP-08 | P1 | Presseseite `/presse` + Pressekit | Repo | M | Grundlage für jede PR; Journalisten-Fakten aus einer Quelle |
| OP-09 | P1 | Digital PR: Startup-/ChatGPT-/25-Sprachen-Story (brutkasten, leadersnet, MeinBezirk Ottakring) | extern | M | 2–5 starke redaktionelle Links, Markensuche |
| OP-10 | P1 | Communitymedien BKS/TR/PL/Biber + Expat-Netzwerke | extern | M | Nachfrage in Nicht-DE-Sprachen (43 % Umsatz) |
| OP-11 | P2 | Outreach-Tool: Kategorien `presse`, `verzeichnis`, `hochzeit`, `event`, `community` + Startvorlagen | Repo | M | strukturierte PR-Pipeline statt Tabelle |
| OP-12 | P2 | Hotel-Concierge-Programm (persönlich), Eventlocations, Hochzeitsplanung | extern | L | Umsatz zuerst; vereinzelt Erwähnungen |
| OP-13 | P2 | LinkedIn-**Unternehmens**seite statt Personenprofil; Pinterest, Facebook-Seite; `sameAs` aktualisieren | extern + Admin | S | Entität, Bildersuche (Pinterest) |
| OP-14 | P2 | Linkwürdige Inhalte aus eigenen Daten (Hypothese) | Repo | M–L | natürliche Links von Ratgebern/Expat-Seiten |
| OP-15 | P3 | Partner-Floristik-Badge (optional, Markenanker, `rel` frei wählbar) | Repo | S | Vertrauen; kein Ranking-Ziel |
| OP-16 | P3 | Restaurants im 16. Bezirk (Grätzl-Netzwerk) | extern | M | Umsatz/Bekanntheit, kaum SEO |

## 6. Lokale Entität & Verzeichnisse

**Kanonische NAP (aus `content/settings.json`):** Blumora · Bachgasse 22/11, 1160 Wien · +43 670 2023515 ·
office@blumora.at · https://blumora.at. In jedem Profil exakt gleich schreiben. Öffnungszeiten:
`brand.openingHours` ist leer → **[…] Servicezeiten vom Inhaber festlegen** (Lieferfenster 9–22 Uhr sind
belegt, Erreichbarkeit WhatsApp/Telefon nicht).

### Google Business Profile (OP-02)
- Richtlinien (support.google.com/business/answer/3038177): Profil erlaubt, wenn der Betrieb eine
  besuchbare Adresse hat **oder zu den Kund:innen kommt**. Blumora liefert an die Adresse →
  **Service-Area-Business**, Adresse **ausblenden** (Wohn-/Büroadresse nicht anzeigen), Einzugsgebiet
  „Wien“ bzw. die 23 Bezirke. Ob die Bachgasse besuchbar ist: **[…] Inhaber**.
- **Name exakt „Blumora“** – keine Zusätze wie „Blumenversand Wien“ (Richtlinie: unnötige Zusätze →
  Sperrrisiko).
- Kategorie: „Florist“ als Haupt-, „Blumenlieferdienst“ (falls angeboten) als Zusatz; Website
  `https://blumora.at/`, Telefon, WhatsApp-Chat-Link, Leistungen (Same Day, Express 1–2 h je nach
  Verfügbarkeit, Sonntag, Hotels/Krankenhäuser), echte Fotos der gebundenen Sträuße.
- Verifizierung läuft meist per Video – Lager/Arbeitsplatz/Fahrzeug/Branding zeigen können.
- Keine Fake-Bewertungen, kein Bewertungs-Kauf, keine Mitarbeiterbewertungen.

### Bing Places / Apple Business Connect (OP-04)
- Bing Places: `bing.com/forbusiness` → „Import from Google Business Profile“; bei verifiziertem
  Google-Profil wird Bing automatisch verifiziert und kann laufend synchronisiert werden.
  *Hypothese:* Bing-Daten sind für Copilot und (teilweise) ChatGPT-Suche relevant.
- Apple Business Connect (`apple.com/business/connect`, kostenlos): Ob Service-Area-Betriebe ohne
  besuchbare Adresse in Österreich angelegt werden können, ist **nicht verifiziert** → im Portal prüfen.

### Verzeichnisse (OP-06)
| Verzeichnis | Status/Hinweis | Quelle |
|---|---|---|
| Herold (Gelbe Seiten) | kostenloser Firmeneintrag über Formular bzw. „Mein Herold“; Bearbeitung nur mit Zugang. Bezahlte Vorreihung **nicht** nötig. | herold.at/ratgeber/online-praesenz/mehr-aus-herold-firmeneintrag/ |
| WKO Firmen A-Z | für Kammermitglieder kostenlos; Name/Standort kommen aus dem GISA; Profil (Website, Beschreibung, Sichtbarkeit) im WKO-Konto pflegen. Mitgliedschaft/Gewerbe: **[…] Inhaber** | wko.at/service/faq-firmen-a-z |
| Trustpilot | Unternehmensprofil kostenlos beanspruchen (business.trustpilot.com/signup); bezahlte Pläne nicht nötig | WebSearch |
| FirmenABC | zeigt Firmenbuch-/UID-Daten; Erfahrungsbericht über aggressive Paket-Verkäufe → nur kostenlose Basis, **keinen Vertrag am Telefon** | herold.at-Bewertung (Einzelmeinung) |
| Expatica Directory (AT) | „Add listing“, Preise unbekannt, keine Blumen-Kategorie (nächste: „Online Shopping“) | expatica.com/at/directory/ |
| wien.info | listet Ladengeschäfte (z. B. Floristen); für reinen Onlinehandel vermutlich nicht vorgesehen → nur prüfen | wien.info/en/das-blumenhaus-zum-dom-446246 |

**Nicht tun:** Massen-Eintragsdienste, „500 Verzeichnisse für 49 €“, Linkfarmen, Webkataloge ohne
redaktionelle Prüfung.

## 7. Bewertungen (OP-05)

- Ziel: **jede** gelieferte Bestellung bekommt eine Bitte um Bewertung – nicht nur zufriedene
  Kund:innen (Google verbietet „Review Gating“; Trustpilot ebenso).
- Keine Gegenleistung für Bewertungen (kein Gutschein, kein Gewinnspiel) – verstößt gegen Google-
  Richtlinien und UWG-Risiko.
- **Repo:** Die bestehende Bewertungs-Mail/`/bewertung` (eigene Bewertungen mit Foto/Video) um
  optionale Links „Auch auf Google bewerten“ / „Auf Trustpilot bewerten“ ergänzen – für **alle**,
  unabhängig von der Sternezahl, erst **nachdem** die eigene Bewertung abgeschickt wurde oder parallel.
  Links als Einstellungen (Admin-Feld `reviewLinks.google`, `reviewLinks.trustpilot`; leer = ausgeblendet),
  Produktion via Content-Migration. Das Klick-Tracking (`review_clicked`) existiert bereits.
- Eigene Bewertungen erst als Sterne/`AggregateRating` auszeichnen, wenn echte vorliegen
  (STRUCTURED-DATA-MERCHANT.md).

## 8. Digital PR

### Belegte Aufhänger (nur Inhaber-/Repo-Fakten)
- Online-Blumenversand **nur für Wien**, alle 23 Bezirke, Montag–Sonntag, einstündige Zeitfenster
  9–22 Uhr, Same Day bis 18:30 (sonntags 17:45) solange ein Fenster frei ist, **Express in 1–2 Stunden
  ohne Aufpreis je nach Verfügbarkeit**.
- Shop in **25 Sprachen**, Bestellung aus dem Ausland, sichere Online-Zahlung, persönlicher
  WhatsApp-Service, Lieferung an Hotels, Restaurants und Krankenhäuser, Wiener Partner-Floristik bindet
  jeden Strauß frisch.
- Seit wenigen Wochen online (vorher bloomery.at), zahlende Kund:innen aus mehreren Ländern ohne
  Google Ads. **[Nur mit Freigabe des Inhabers]:** „Bestellungen über ChatGPT-Empfehlungen“, „rund 43 %
  des Bestellwerts aus nicht-deutschen Shopversionen“ – starker Startup-/Tech-Winkel, aber
  Geschäftszahlen → bewusst entscheiden.
- **Fehlt für Presse:** Gründer:in-Zitat, Gründungsdatum, Motivation, Foto, Team, Firmenform → **[…]**.

### Presseseite (OP-08, Repo)
- Route `/presse` (DE) bzw. `/en/press` als CMS-Seite (`content/pages.json` + Content-Migration
  `2026-12-xx-seo-press-page`, Unit-Test), Inhalt: Kurzbeschreibung (50/150 Wörter), Faktenblatt (nur
  belegte Fakten, s. o.), Logo-Download (SVG/PNG aus `public/`), 3–5 Pressefotos (echte Sträuße),
  Pressekontakt (office@blumora.at). **Kein** Hinweis auf die Altdomain bloomery.at, bis O-7 (GEO.md, anwaltliche
  Prüfung EU-Marke „BLOOMERY“) entschieden ist – danach nur über eine eigene Migration. Platzhalter `[…]` für
  Gründungsgeschichte. Footer-Link „Presse“ (neuer UI-Key → alle 25 Sprachen) oder nur in „Über uns“
  verlinken (vorhandene Keys wiederverwenden).
- Kein „Bekannt aus“-Logo-Band, solange es keine echten Erwähnungen gibt.

### Ratgeberlisten (OP-07)
Bestehende Artikel listen Wiener Blumengeschäfte (herold.at-Blog „17 außergewöhnliche
Blumengeschäfte“, vienna.at „Die schönsten Blumengeschäfte“, 1000things „Die schönsten
Blumengeschäfte in Wien“ mit Abschnitt Sonntag/Lieferung, ganz-wien.at „Blumen verschicken“, Falter
Best of Vienna). Winkel: Blumora ist kein Laden, sondern füllt die Lücken der Listen – **Sonntag,
Abendfenster bis 22 Uhr, Express, Bestellung in 25 Sprachen aus dem Ausland**. Bitte um Aufnahme bzw.
Aktualisierung, kein Linktausch, keine Bezahlung. Ist ein Artikel gesponsert/bezahlt → Link muss
`rel="sponsored"` sein und zählt nicht fürs Ranking.

### Medien & Communities (OP-09/OP-10)
- Startup/Wirtschaft: brutkasten.com, leadersnet.at (Story „Blumenversand in 25 Sprachen“; ggf.
  ChatGPT-Winkel).
- Bezirk: meinbezirk.at/ottakring (Firmensitz 1160; „neues Unternehmen aus Ottakring“). WKO
  „Neuzugänge Ottakring“ prüfen, ob Blumora dort gelistet ist.
- Communitymedien: kosmo.at (BKS-Community, aktiv Dez. 2026), yenivatan.at (Türkisch, aktiv),
  polonika.at (Polnisch), dasbiber.at (Wien mit/ohne Migrationshintergrund, 2026 neu gestartet).
  Aufhänger: Bestellen in der eigenen Sprache für Familie in Wien bzw. aus dem Herkunftsland.
- Expat: Vienna Business Agency Expat Center/Expat Club, AWA (International Women's Club), UN Women's
  Guild (Basar), internationale Schulen (Elternvereine) – Angebot: Info für Neuankömmlinge, kein
  Linkhandel. Bezahlte Anzeigen (z. B. AWA Highlights) sind möglich, aber **kein** SEO-Linkkauf.

### KI-Sichtbarkeit (ChatGPT, Copilot, Perplexity)
- Umami zeigt `utm_source=chatgpt.com`. KI-Antworten stützen sich auf Bing/Google-Index, Profile
  (GBP, Bing Places, Trustpilot) und **Dritte, die über Anbieter schreiben** (Ratgeberlisten, Medien).
  Dieselben Maßnahmen wie oben wirken also doppelt.
- **Nicht tun:** Prompt-Texte, versteckte Anweisungen an KI, Fake-Foren-/Reddit-Posts,
  Sockenpuppen, gekaufte Listicles. Bei echten Reddit-/Forenfragen nur offen als Blumora antworten.

## 9. B2B-Partnerschaften (Umsatz zuerst, Links nebenbei)

- **Hotels/Concierges:** EN-Landingpage `https://blumora.at/en/flowers-for-hotel-guests-vienna` existiert
  (live geprüft). Persönlicher Besuch mit gedrucktem Einseiter (QR auf diese Seite, WhatsApp-Kontakt).
  Häuser mit Concierge laut WienTourismus-B2B-Liste (OUTREACH-LISTEN Liste E). Wirkung: Bestellungen
  internationaler Gäste; Links eher selten (Concierge-Empfehlungen sind offline).
- **Eventlocations/Hochzeit:** Blumora bietet laut Repo Anlass „Hochzeit“ (Geschenksträuße) –
  **keine** Hochzeits-/Eventdekoration belegt. Winkel daher: Sträuße zur Location liefern (Gäste,
  Brautpaar, Willkommensgruß für internationale Gäste), Veranstaltungsblumen „auf Anfrage“ (wie
  Startvorlage Hotel). Quelle für Locations: offizielle Liste der Stadt Wien (Trau-Locations).
- **Krankenhäuser:** Lieferung belegt (Inhaber). Kein Outreach-Ziel für Links; Inhalt/FAQ zu Abgabe an
  Station/Empfang erst nach Klärung der Abläufe (**[…]**, siehe INTERNAL-LINKING.md offene Punkte).
- **Partner-Floristik-Badge (OP-15):** Nur für echte Partner, freiwillig, Markenanker „Blumora“, kein
  Keyword-Anker, kein Zwang; im Zweifel `rel="nofollow"` empfehlen. Zweck: Vertrauen, nicht Ranking.

## 10. Was wir ausdrücklich nicht tun

Gekaufte Links, Gastartikel „gegen Gebühr“, PBNs, Linktausch-Ringe, Massen-Verzeichnisse,
Keyword-Anker in Badges/Widgets, Kommentar-/Forenspam, Fake- oder incentivierte Bewertungen, Review
Gating, Kaltakquise-Mails ohne Rechtsgrundlage, Behauptungen ohne Beleg (Lieferzeitgarantien, Sterne,
„Nr. 1“), Botschaften/Inhalte zur Manipulation von KI-Systemen.

## 11. Repo vs. extern

**Im Repo umsetzbar**
1. OP-01 Outreach-Rechtsgrundlage (Typ `OutreachContact`, Validierung `src/lib/outreach/validate.ts`,
   Senden in `service.ts` blockieren, Admin-UI, `docs/OUTREACH.md`, Tests `tests/unit/outreach-*.test.ts`).
2. OP-03 Altdomain-Weiterleitung im Proxy (301, ein Sprung) + Test.
3. OP-05 Bewertungs-Links (Einstellung + Anzeige nach eigener Bewertung) + Migration + Test.
4. OP-08 Presseseite (CMS-Seite, Migration, Test; UI-Keys nur wenn nötig, dann alle 25 Sprachen).
5. OP-11 Outreach-Kategorien + Startvorlagen (Presse DE/EN, Ratgeber-Aufnahme DE, Community DE/EN,
   Expat EN, Hochzeit DE/EN, Eventlocation DE) in `src/lib/outreach/starter-templates.ts`,
   `parseCategory` in `import.ts`; Startvorlagen werden nur beim ersten Lesen angelegt → neue Vorlagen
   zusätzlich per Datenmigration/Admin-Aktion „fehlende Startvorlagen ergänzen“.
6. OP-13 `sameAs`: neue Profile über Admin-Einstellungen (läuft in Produktion direkt über Postgres; keine
   Repo-Änderung nötig, Repo-Kopie optional per Migration).
7. OP-14 Linkwürdige Inhalte (Hypothesen, nur mit eigenen Daten): „Blumen nach Wien schicken aus dem
   Ausland – Zeitzonen, Lieferfenster, Sprachen“ (existiert als `/en/send-flowers-from-abroad` →
   ausbauen statt neu), Bezirks-Lieferübersicht aus `content/delivery-zones.json` (Gebühren je Bezirk –
   echte Daten), Feiertags-/Sonntagskalender Wien (Lieferung trotz Ladenöffnungs-Sperre).
8. OP-15 Badge-Snippet für Partner (optional).

**Extern (Inhaber)**
Rechtsprüfung (§ 174 TKG/ECG), GBP, Bing, Apple, Herold, WKO, Trustpilot, Search-Console-
Adressänderung + Links-Export, Domain-Verlängerung bloomery.at, LinkedIn-Unternehmensseite,
Pinterest/Facebook, Presse-Fakten liefern (**[…]**), persönliche Besuche Hotels, Pitches an Redaktionen,
Expat-Organisationen.

## 12. Messung

- Search Console monatlich: Links-Export (Anzahl **verweisender Domains ohne bloomery.at**), Markensuchen
  („blumora“), Positionen der acht Kernanfragen, Klicks aus Kartenpaket (GBP-Statistik).
- Umami: Referrer/`utm_source` je Kanal (chatgpt.com, Instagram, Verzeichnisse, Medien); für jede
  Platzierung UTM-Links nutzen, wo der Betreiber es zulässt (`utm_source=herold` usw.).
- Bestellungen je Kanal (`src/lib/attribution.ts` kennt bereits chatgpt/instagram/trustpilot/referral).
- Ziel 90 Tage (Hypothese, keine Prognose): GBP verifiziert mit ersten echten Bewertungen; 10–20
  verweisende Domains ohne bloomery.at, davon ≥ 3 redaktionell aus Wien.

## 13. Offene Fakten […]

- Ist die Bachgasse 22/11 eine besuchbare Adresse? (GBP-Modus, Herold-Anzeige)
- Servicezeiten (Telefon/WhatsApp) für Profile.
- WKO-Mitgliedschaft/Gewerbeberechtigung, Firmenform (für WKO Firmen A-Z, FirmenABC).
- Gründungsgeschichte, Gründer:in-Zitat und -Foto, Gründungsdatum, Pressefotos.
- Freigabe, ob „Verkäufe über ChatGPT“ und „43 % nicht-deutsch“ öffentlich genannt werden dürfen.
- Ob Veranstaltungs-/Hochzeitsfloristik (über Geschenksträuße hinaus) angeboten wird.
- Ob bestehende Partner-Floristiken öffentlich genannt werden dürfen.
- Die drei externen Nicht-bloomery-Links (Search Console).

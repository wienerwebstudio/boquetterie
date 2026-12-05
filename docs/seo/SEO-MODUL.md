# SEO-Modul im Admin – Search Console, Chancen-Score, Aufgabenliste (Plan, Stand 2026-12-05)

> **Umsetzungsstand 2026-12-05:** Phasen 1–4 und die Zusammenführung mit dem GEO-Report (Tab `ki`) sind gebaut.
> Bedienung, Einrichtung und Abweichungen vom Plan: [`docs/SEO-DASHBOARD.md`](../SEO-DASHBOARD.md).

Ziel: Eine Admin-Ansicht `/admin/seo`, die aus **echten Daten** zeigt, wo organische Bestellungen am schnellsten
und nachhaltig wachsen können, und daraus eine priorisierte Aufgabenliste macht. Messgröße ist
**profitabler organischer Umsatz**, nicht die Zahl indexierter URLs.

**Grundsätze**

- **Nur lesend.** Das Modul ändert keine Live-Seite, keine Inhalte, keine Sitemap, nichts in Search Console.
  Es schreibt nur eigene Laufzeitdaten (`data`-Dokumente: Importe, Status der Aufgaben, Notizen).
  Jede Aufgabe verlinkt in den passenden Admin-Editor; ändern muss ein Mensch.
- **Keine erfundenen Zahlen.** Keine Suchvolumen, keine Branchen-CTR als Tatsache. Wo ein Modellwert nötig ist
  (erwartete CTR je Position), ist er als **Annahme** beschriftet, im Admin sichtbar und wird durch eigene Daten
  ersetzt, sobald genug vorhanden sind. Keyword-Ideen ohne Daten heißen „Hypothese“.
- **Env-aktiviert mit Fallback** (CLAUDE.md): Ohne Google-Zugang funktioniert alles über **CSV-Import** der
  Search-Console-Exporte. Mit `GSC_SERVICE_ACCOUNT_JSON` + `GSC_SITE_URL` kommen die Daten täglich über die
  offizielle Search Analytics API.
- Datenzugriff nur über `src/lib/cms.ts` (neue `data`-Dokumente, siehe §5). Kein Content-Dokument wird geändert,
  daher ist **keine Content-Migration** nötig. Der Admin ist deutsch-only und nutzt keine `src/i18n/messages` –
  **keine neuen Message-Keys** in den 25 Sprachen.

---

## 1. Bestand – was wiederverwendet wird (nicht duplizieren)

| Was | Wo | Verwendung im SEO-Modul |
|---|---|---|
| Kanal pro Bestellung (`channel`, `referrerDomain`, `utm*`, `landing`) | `src/lib/attribution.ts`, `OrderAnalytics` in `src/types/index.ts:490`, gesetzt über `orderAnalyticsFromRequest` (`src/lib/analytics-server.ts`) | organische Bestellungen = `channel` `google`/`bing` (+ Suchmaschinen, die heute als `referral` landen, §7.8); `landing` = Einstiegsseite → Join mit GSC-Seite |
| Dashboard-Rechenlogik (Testzahlungen raus, Teilerstattungen, Rohertrag) | `src/lib/analytics-dashboard.ts` (`buildDashboard`, `shiftDate`, `isTest` – heute nicht exportiert) | `isTest` als `isTestOrder` exportieren (keine Verhaltensänderung); Rohertrag pro Bestellung über `orderCost` aus `src/lib/order-metrics.ts` |
| Umami-Lesezugriff | `src/lib/umami-api.ts` (`getStats`, `getMetric`, `umamiRange`) | um optionale Filter erweitern (§7.9), sonst unverändert |
| „Wie hast du uns gefunden?“ | `src/lib/found-via.ts`, `order.foundVia` | Zusatzsignal „Google-Suche“/„Google Maps“ pro Bestellung (Selbstauskunft) |
| CSV/TSV-Parser mit Trennzeichen-Erkennung und Anführungszeichen | `src/lib/outreach/import.ts` (`parseDelimited`, `detectDelimiter`) | wiederverwenden (ggf. nach `src/lib/csv-parse.ts` verschieben und aus `outreach/import.ts` re-exportieren) |
| Seitentyp und Sprache einer öffentlichen URL | `pageTypeFromPath` (`src/components/analytics/event-props.ts:51`), `resolvePublicPath`/`stripLocale` (`src/i18n/paths.ts`) | GSC-Seiten → Sprache × Seitentyp |
| Sitemap-Erzeugung | `src/app/sitemap.ts` (default export, über `cms.ts`) | direkt aufrufen (kein HTTP-Selbstabruf) für den Indexierungs-Abgleich |
| Cron-Muster | `netlify/functions/cron-*.mts` + `netlify/lib/cron-trigger` + `authorizeCron` (`src/lib/mail/cron.ts`) | `cron-seo-sync` analog |
| Admin-Bausteine | `src/components/admin/controls.tsx` (`PageHeader`, `Card`, `Stat`, `Table`, `Banner`, `EmptyState`), Tab-/Zeitraum-Navigation wie `src/app/admin/analytics/page.tsx` | gleiche Optik |
| Admin-Schutz | `src/proxy.ts` (Cookie `bl_admin`), `requireAdmin()`/`isAdminAuthenticated()` (`src/lib/admin-session.ts`) | jede Action/Route prüft zusätzlich selbst |
| Geplanter GEO-Report unter `/admin/seo` | `docs/seo/GEO.md` §8 (noch nicht gebaut) | **eine** Seite `/admin/seo` mit Tabs; der GEO-Report wird später ein Tab „KI & GEO“. Nav-Label „SEO & KI“ |
| Keyword-Mapping (primäre URL je Thema) | `docs/seo/KEYWORD-MAPPING.md` | Startliste für Keyword-Tracking (§7.2), Ziel-URL je Keyword |

Live-Befund (2026-12-05, nur lesend): `https://blumora.at/sitemap.xml` liefert **2.646 `<loc>`**, davon 104 je
Fremdsprache × 24 = 2.496 und 150 deutsche (u. a. 71 Produkte, 13 Kategorien, 10 Anlässe, DE-Themenseiten); 7,6 MB wegen der
hreflang-Alternativen. `bloomery.at/` → 308 → `blumora.at/de` → 308 → `/` (zwei Sprünge; siehe ONPAGE/OFFPAGE).

---

## 2. Datenquellen und Betriebsarten

| Modus | Aktiv, wenn | Liefert | Grenzen |
|---|---|---|---|
| **API** | `GSC_SERVICE_ACCOUNT_JSON` und `GSC_SITE_URL` gesetzt | Tageswerte für Suchanfrage × Seite, Land × Seite, Tagessummen; Sitemap-Status; optional URL-Prüfung (Stichprobe) | API liefert „top rows“, nicht garantiert alle; anonymisierte Suchanfragen fehlen in Zeilen mit `query` (Summen nur aus der Datumsabfrage); Daten in PT-Zeitzone; ca. 2–3 Tage Verzug für „final“ |
| **CSV** (Fallback, sofort nutzbar) | immer | Export aus Search Console → Leistung → „Exportieren“ (Dateien `Queries.csv`, `Pages.csv`, `Countries.csv`, `Devices.csv`, `Dates.csv`, `Filters.csv`) | je Tabelle höchstens die Top-1.000-Zeilen; **keine Kombination Suchanfrage × Seite** (Kannibalisierung nur mit Zusatz-Export, §3.3); Zeitraum = gewählter Export-Zeitraum |
| **Inhaber-Werte** | manuell im Admin | Positions-Stichtagswerte und Indexierungszahlen (z. B. Stand 2026-12-03) | nur Momentaufnahmen |
| **Bestellungen** | immer | organische Bestellungen, Umsatz, Rohertrag, Einstiegsseite, Sprache | Kanal mit Zustimmung = letzter Nicht-Direkt-Kontakt (30 Tage), ohne Zustimmung nur der Kontakt dieses Seitenaufrufs |
| **Umami** | `UMAMI_API_KEY` (wie heute) | Besuche aus Google je Einstiegsseite (nur mit Zustimmung) | Untergrenze |

Die Analyse arbeitet in beiden Modi auf **derselben Zwischenform** (`SeoWindowData`, §5.3). API-Tageszeilen werden
pro Zeitraum aggregiert; CSV-Importe liefern sie direkt für ihren Export-Zeitraum.

---

## 3. Search Console – Anbindung

### 3.1 API (offizielle Dokumentation geprüft am 2026-12-05)

- **Auth (Service Account, ohne neue Abhängigkeit):** JWT RS256 mit `node:crypto` (`createSign("RSA-SHA256")`).
  Header `{"alg":"RS256","typ":"JWT"}`, Claims `iss = client_email`, `scope = https://www.googleapis.com/auth/webmasters.readonly`,
  `aud = token_uri` (Standard `https://oauth2.googleapis.com/token`), `iat`, `exp = iat + 3600`.
  `POST token_uri` mit `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=<jwt>` → `access_token`.
  Token im Speicher bis 60 s vor Ablauf cachen. **Nur der Lese-Scope** wird angefragt.
- **Search Analytics:** `POST https://www.googleapis.com/webmasters/v3/sites/{encodeURIComponent(siteUrl)}/searchAnalytics/query`.
  `siteUrl` = `sc-domain:blumora.at` (Domain-Property) oder `https://blumora.at/` (URL-Präfix, mit Schrägstrich).
  Body: `startDate`, `endDate` (YYYY-MM-DD, **PT**), `dimensions`, `type: "web"`, `rowLimit: 25000` (max.),
  `startRow` (Paging, bis weniger als `rowLimit` Zeilen kommen), `dataState: "final"` (Standard) bzw. `"all"` nur
  für eine „vorläufig“-Anzeige. Antwort: `rows[].keys`, `clicks`, `impressions`, `ctr` (0–1), `position`;
  bei `dataState: "all"` + `date` ggf. `metadata.first_incomplete_date`.
- **Drei Abfragen pro Tag/Zeitraum:**
  1. `dimensions: ["date"]` → Tagessummen (inkl. anonymisierter Anfragen; Basis für Gesamtzahlen).
  2. `dimensions: ["date", "query", "page"]` → Keyword-, Seiten-, Kannibalisierungs-Analysen.
  3. `dimensions: ["date", "country", "page"]` → Länder × Sprachversion. `country` kommt als ISO-3166-1-alpha-3.
  Optional später: `["date","device"]`.
- **Sitemaps (Status-Box):** `GET …/sites/{siteUrl}/sitemaps` → `path`, `lastDownloaded`, `isPending`, `errors`,
  `warnings`, `contents[].submitted`. `contents[].indexed` ist laut Doku **veraltet – nicht verwenden**.
- **URL-Prüfung (optional, Stichprobe):** `POST https://searchconsole.googleapis.com/v1/urlInspection/index:inspect`
  mit `{ inspectionUrl, siteUrl, languageCode: "de-AT" }` → `inspectionResult.indexStatusResult`
  (`verdict`, `coverageState`, `indexingState`, `lastCrawlTime`, `googleCanonical`, `userCanonical`, …).
  Kontingent laut Doku 2.000 Abrufe/Tag und 600/Minute pro Property → Standard **aus**; mit
  `GSC_URL_INSPECTION_DAILY=20` werden täglich 20 URLs aus „in Sitemap, ohne Impressionen“ rotierend geprüft.
- **Kontingente (Doku):** Search Analytics 1.200 Abfragen/Minute pro Property und pro Nutzer; zusätzlich ein nicht
  beziffertes „Load“-Kontingent, das bei `query`+`page` und langen Zeiträumen am stärksten steigt → Tageszeiträume
  einzeln abfragen, Backfill in Monatsblöcken.
- **Sync-Strategie** (`src/lib/seo/sync.ts`):
  - Täglich (Cron): die letzten `GSC_SYNC_DAYS` (Standard 5) Tage neu holen und **ersetzen** (finale Daten
    kommen verspätet; Überschreiben macht den Lauf idempotent).
  - Backfill: bis 16 Monate zurück, **ein Monat pro Lauf** (Cursor `backfillCursor` in `seo-gsc-meta`), damit ein
    Lauf sicher unter dem Funktions-Zeitlimit bleibt. Auslösbar per Button im Tab „Daten“ und durch den Cron.
  - Fehler: nur HTTP-Status + Pfad loggen, **nie** Token, Schlüssel oder Antwort-Body mit Nutzerdaten. 401/403 →
    Admin-Hinweis „Service-Account in Search Console als Nutzer hinzufügen“.
- **Env-Variablen** (in `.env.example` und hier dokumentieren):

| Variable | Beispiel | Wirkung |
|---|---|---|
| `GSC_SERVICE_ACCOUNT_JSON` | Inhalt der JSON-Schlüsseldatei, einzeilig **oder** Base64 | aktiviert den API-Modus (beide Formen werden erkannt) |
| `GSC_SITE_URL` | `sc-domain:blumora.at` | Property; ohne → API-Modus aus |
| `GSC_SYNC_DAYS` | `5` | optional: wie viele zurückliegende Tage täglich ersetzt werden |
| `GSC_URL_INSPECTION_DAILY` | `0` | optional: URL-Prüfungen pro Tag (Stichprobe), 0 = aus |

  Ohne diese Variablen: kein API-Aufruf, `/api/cron/seo-sync` antwortet `{ ok: true, skipped: "no-gsc" }`.

### 3.2 CSV-Import (Fallback)

- **Upload:** Route-Handler `POST /admin/seo/import` (Admin-Cookie geprüft, `multipart/form-data`, mehrere Dateien,
  max. 5 MB gesamt). Server Actions haben ohne Konfiguration nur 1 MB Body – deshalb Route statt Action.
  Optional `.zip` direkt (kleiner reiner ZIP-Leser mit `zlib.inflateRawSync`, nur „stored“/„deflate“) –
  Phase 2; zuerst reichen die entpackten CSVs.
- **Dateityp-Erkennung über die Kopfzeile** (`detectGscTable`), Aliase EN + DE, Groß-/Kleinschreibung und
  Leerzeichen egal:
  - Suchanfragen: `Top queries` · `Query` · `Suchanfrage` · `Häufigste Suchanfragen`
  - Seiten: `Top pages` · `Page` · `Seite` · `URL`
  - Länder: `Country` · `Land`
  - Geräte: `Device` · `Gerät`
  - Datum: `Date` · `Datum`
  - Kennzahlen: `Clicks`/`Klicks`, `Impressions`/`Impressionen`, `CTR`, `Position`
  - Die deutschen Bezeichnungen sind **zu bestätigen** mit einem echten Export des Inhabers (offene Aktion E-3).
    Unbekannte Kopfzeile → Vorschau mit Spaltenzuordnung von Hand (wie Outreach-Import), nichts wird geraten.
- **Zahlen:** `parseGscNumber` versteht `1,234` / `1.234` / `1 234` (Tausender), `2.86%` / `2,86 %` (CTR → 0,0286),
  `12.3` / `12,3` (Position). Regel: CTR-Spalte endet auf `%`; bei Klicks/Impressionen sind `.`/`,` immer
  Tausendertrenner (ganzzahlig); bei Position ist das letzte Trennzeichen das Dezimalzeichen.
- **Zeitraum:** aus `Dates.csv` (min/max), sonst aus dem Formular („von/bis“ ist dann Pflicht). `Filters.csv` wird
  gespeichert und angezeigt (z. B. Suchtyp), aber nicht interpretiert.
- **Vergleichs-Export** („Datum → Vergleichen“): Kopfzeilen mit zwei Kennzahl-Gruppen (z. B. `Last 28 days Clicks`,
  `Previous 28 days Clicks`) → zwei Zeiträume aus einem Import; beide Zeiträume müssen im Formular bestätigt werden.
- **Ein Import = ein Snapshot** (`SeoCsvImport`, §5.2), neuere Importe mit gleichem Zeitraum ersetzen ältere
  (Nachfrage im UI). Import löschbar.

### 3.3 Suchanfrage × Seite ohne API

Der Standard-Export kennt keine Kombination. Zwei Wege, beide als eigener Dateityp `queryPage` importierbar
(Spalten: Suchanfrage, Seite, Klicks, Impressionen, [CTR], Position; Zuordnung über Aliase/Vorschau):
1. Search Console → Leistung → Filter „Seite = …“ → Suchanfragen exportieren (je wichtige Seite; Seite wird im
   Formular angegeben).
2. Looker Studio mit dem Google-Connector „Search Console“ (Tabelle mit Suchanfrage + Landingpage) → CSV.

Ohne diese Daten zeigt der Tab „Kannibalisierung“ einen Hinweis statt leerer Ergebnisse.

---

## 4. Admin-Oberfläche `/admin/seo`

Server Component, `export const dynamic = "force-dynamic"`, `searchParams` als Promise (`await`). Navigation wie
`/admin/analytics`: Tabs per `?tab=`, Zeitraum `?range=7|28|90` (Vergleich immer mit dem gleich langen
Vorzeitraum). Kopf: Datenquelle („API, Stand …“ / „CSV-Import vom …, Zeitraum …“), letzter vollständiger Tag,
Hinweis „GSC-Daten in US-Pazifikzeit, Bestellungen in Wiener Zeit“.

| Tab (`?tab=`) | Inhalt |
|---|---|
| `aufgaben` (Standard) | Priorisierte Aufgabenliste (§8) mit Score, Begründung, Belegen, Aufwand, Status, Link in den Admin-Editor; Filter Sprache/Typ/Status |
| `suchanfragen` | Keyword-Tracking (beobachtete Keywords: Position 7/28/90, Δ, Impressionen, Klicks, CTR vs. erwartet, Ziel-URL vs. tatsächlich rankende URL), darunter alle Suchanfragen mit Gewinnern/Verlierern/neu/weg; Marken-Suchen getrennt |
| `quick-wins` | Position 8–30 mit Impressionen (Schwellen einstellbar), sortiert nach Score; Gruppe „knapp dahinter (30–40)“ separat |
| `seiten` | Landingpage-Performance: Klicks, Impressionen, CTR, Position, Top-Suchanfragen, **organische Bestellungen, Umsatz, Rohertrag, Umsatz pro Klick**, Umami-Google-Besuche |
| `kannibalisierung` | Suchanfragen mit mehreren URLs (§7.5), Vorschlag primäre URL, Sprachvarianten-Konkurrenz getrennt |
| `laender` | Matrix Land × Shop-Sprache (Impressionen, Klicks, CTR, Position) + Umsatz je Bestell-Sprache; Auffälligkeiten |
| `indexierung` | Sitemap vs. Impressionen je Sprache × Seitentyp; Inhaber-Stichtagswerte; Sitemap-Status (API); URL-Prüfungs-Stichprobe |
| `umsatz` | Organische Bestellungen/Umsatz/Rohertrag 7/28/90 mit Vorzeitraum, nach Einstiegsseite und Sprache, Umsatz pro GSC-Klick, Anteil am Gesamtumsatz; Umami-Google-Besuche; Link zu Analytics → Marketing (keine Doppelung der Kanaltabelle) |
| `daten` | Modus/Status, Sync-Button + Backfill-Fortschritt (API), CSV-Upload + Importliste, Inhaber-Stichtagswerte erfassen, Einstellungen (Marken-Begriffe, Kaufabsicht-Wortlisten, Schwellen, CTR-Annahme) |
| `ki` (später) | GEO-Report laut `docs/seo/GEO.md` §8 |

- Nav (`src/components/admin/admin-shell.tsx`, `NAV`): nach „Analytics“ `{ href: "/admin/seo", label: "SEO & KI", icon: Search }` (lucide).
- Keine Kundendaten in der Ansicht (nur Bestell-IDs als Link, Summen).
- Jede Zeile mit Quelle: „GSC API“, „CSV 2026-11-06 – 2026-12-03“, „Inhaber 2026-12-03“, „Bestellungen“, „Umami (nur mit Zustimmung)“, „Annahme“.

---

## 5. Datenmodell und Speicherung

Alles als `data`-Dokumente über neue typisierte Zugriffe in `src/lib/cms.ts` (Muster wie Outreach:
`readDataDoc`/`getStore().set("data", …)`). JSON-Store: `data/*.json` (git-ignoriert), Produktion: Tabelle `documents`.

### 5.1 Dokumente

| Dokument | Typ | Inhalt / Größe |
|---|---|---|
| `seo-gsc-meta` | `SeoGscMeta` | Modus, Property, letzter Sync, letzter finaler Tag, Backfill-Cursor, letzte Fehler (nur Status) |
| `seo-gsc-daily` | `SeoDailyTotal[]` | Tagessummen (≈ 500 Zeilen für 16 Monate) |
| `seo-gsc-qp-YYYY-MM` | `SeoShard` | Tageszeilen Suchanfrage × Seite eines Monats, Wörterbuch-kodiert |
| `seo-gsc-cp-YYYY-MM` | `SeoShard` | Tageszeilen Land × Seite eines Monats |
| `seo-csv-imports` | `SeoCsvImport[]` | CSV-Snapshots (je ≤ 1.000 Zeilen pro Tabelle) |
| `seo-keywords` | `SeoTrackedKeyword[]` | beobachtete Keywords mit Ziel-URL |
| `seo-manual-snapshots` | `SeoManualSnapshot[]` | Inhaber-Werte: Positionen und Indexierungszahlen mit Datum |
| `seo-tasks` | `SeoTaskState[]` | nur der **Zustand** von Aufgaben (Status, Notiz, Baseline) – Aufgaben selbst werden jedes Mal neu berechnet |
| `seo-config` | `SeoConfig` | Marken-Begriffe, Wortlisten, Schwellen, Score-Parameter; fehlt → Code-Standard |
| `seo-inspections` | `SeoInspection[]` | Ergebnisse der URL-Prüfungs-Stichprobe (max. 2.000 Einträge, älteste fallen raus) |

### 5.2 Typen (`src/lib/seo/types.ts`, rein)

```ts
export type SeoSource = "api" | "csv" | "manual";
export type SeoIntent = "transactional" | "commercial" | "local" | "informational" | "brand" | "competitor" | "unknown";
export type SeoEffort = "S" | "M" | "L";
export type SeoActionType =
  | "indexability"      // Zielseite noindex / nicht in Sitemap / nicht indexiert
  | "cannibalisation"   // mehrere URLs teilen sich eine Suchanfrage
  | "language"          // Suchsprache ≠ Seitensprache, passende Sprachversion existiert
  | "target-page"       // keine passende Seite – prüfen, ob eine mit echtem Mehrwert nötig ist (nie automatisch)
  | "snippet"           // Position gut, CTR deutlich unter erwartet → Title/Description
  | "content-links"     // Position 11–30 → Inhalt ausbauen + interne Links
  | "protect";          // Umsatz-Seite verliert Position/Klicks

/** Eine Kennzahl-Zeile; Position als Summe position×impressions, damit Zeiträume korrekt aggregieren. */
export interface SeoMetrics { clicks: number; impressions: number; posWeighted: number }

export interface SeoDailyTotal { date: string; clicks: number; impressions: number; position: number }

/** Monats-Shard: rows = [tagImMonat, keyA-Index, keyB-Index, clicks, impressions, posWeighted]. */
export interface SeoShard {
  v: 1; month: string; kind: "qp" | "cp";
  keysA: string[];   // qp: Suchanfragen (normalisiert), cp: Länder (ISO-3, groß)
  keysB: string[];   // Seitenpfade (normalisiert, ohne Host)
  rows: [number, number, number, number, number, number][];
  fetchedAt: string;
}

export interface SeoCsvRow { key: string; clicks: number; impressions: number; position: number; ctr?: number }
export interface SeoCsvImport {
  id: string; importedAt: string; fileNames: string[];
  from: string; to: string;                // Export-Zeitraum
  compareOf?: string;                      // id des Partner-Zeitraums bei Vergleichs-Export
  queries: SeoCsvRow[]; pages: SeoCsvRow[]; countries: SeoCsvRow[]; devices: SeoCsvRow[];
  dates: SeoDailyTotal[];
  queryPages: { query: string; page: string; clicks: number; impressions: number; position: number }[];
  filters: [string, string][];
}

export interface SeoTrackedKeyword {
  id: string; query: string; locale: string; targetPath?: string; intent?: SeoIntent;
  source: "owner" | "gsc" | "hypothese"; note?: string; createdAt: string;
}

export interface SeoManualSnapshot {
  id: string; date: string; source: "owner"; note?: string;
  positions?: { query: string; position: number }[];
  indexing?: { discovered?: number; indexed?: number; notIndexed?: number; discoveredNotIndexed?: number;
               impressions?: number; clicks?: number; externalLinks?: number };
}

export interface SeoTaskState {
  id: string; status: "open" | "doing" | "done" | "dismissed";
  note?: string; updatedAt: string;
  /** Kennzahlen beim Setzen auf "done" – für den Vorher/Nachher-Vergleich nach 28 Tagen. */
  baseline?: { date: string; clicks28: number; impressions28: number; position28: number; revenue28: number };
  dismissedScore?: number;
}

export interface SeoConfig {
  brandTerms: string[];        // Standard: ["blumora"]; "bloomery" separat als legacyBrandTerms
  legacyBrandTerms: string[];  // ["bloomery"] – Altmarke, nur beobachten, keine Seiten darauf (GEO.md §12)
  competitorTerms: string[];   // leer; Inhaber pflegt
  intentTerms: Partial<Record<Exclude<SeoIntent, "brand" | "competitor" | "unknown">, string[]>>; // Wortlisten je Absicht, sprachübergreifend
  quickWin: { minPosition: number; maxPosition: number; minImpressions: number };  // 8, 30, 20
  cannibalisation: { minShare: number; minImpressions: number };                   // 0.1, 10
  ctrPrior: [position: number, ctr: number][];  // Annahme, siehe §6.1
  ctrShrinkK: number;          // 500 Impressionen
  valueShrinkK: number;        // 30 Klicks
  scoreScaleEur: number;       // 25
  scoreScaleClicks: number;    // 5
  useGrossProfit: boolean;     // true: Rohertrag, false: Umsatz
}
```

### 5.3 Zwischenform für die Analyse

```ts
export interface SeoWindowData {
  from: string; to: string; source: SeoSource | "mixed";
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  queries: Map<string, SeoMetrics>;                 // Suchanfrage
  pages: Map<string, SeoMetrics>;                   // Seitenpfad
  queryPages: Map<string, Map<string, SeoMetrics>> | null;   // null = keine Kombidaten (CSV ohne queryPage)
  countryPages: Map<string, Map<string, SeoMetrics>> | null;
  countries: Map<string, SeoMetrics>;
}
export interface SeoComparison { current: SeoWindowData; previous: SeoWindowData | null; days: 7 | 28 | 90 }
```

`buildWindow(shards, daily, from, to)` (API) bzw. `windowFromCsv(import)` (CSV) → `SeoWindowData`.
Zeiträume: Ende = letzter **finaler** Tag (API) bzw. Export-Ende (CSV); Vorzeitraum = gleich lang direkt davor.
Bestellungen werden für **dieselben Kalendertage** gezählt (Wiener Datum; die 9 h Versatz zu PT sind dokumentiert
und für 7/28/90 Tage vernachlässigbar).

---

## 6. SEO Opportunity Score

Für jede Kandidaten-Zeile (Suchanfrage q mit ihrer primären Seite p, Zeitraum 28 Tage, Vorzeitraum 28 Tage).
Alle Funktionen rein in `src/lib/seo/score.ts`, Parameter aus `SeoConfig`.

### 6.1 Erwartete CTR je Position (`src/lib/seo/ctr-curve.ts`)

- **Startannahme (kein gemessener Branchenwert, im Admin als „Annahme“ beschriftet und editierbar):**
  Position 1: 0,28 · 2: 0,16 · 3: 0,11 · 4: 0,08 · 5: 0,06 · 6: 0,045 · 7: 0,035 · 8: 0,03 · 9: 0,025 · 10: 0,02 ·
  15: 0,01 · 20: 0,007 · 30: 0,003 · 50: 0,001. Dazwischen linear interpoliert, jenseits 50 konstant.
- **Eigene Kurve:** Nicht-Marken-Suchanfragen nach Positions-Eimern (1, 2, …, 10, 11–15, 16–20, 21–30, 31–50, 51+)
  gruppieren; je Eimer `E = (Σclicks + k · prior) / (Σimpressions + k)` mit `k = ctrShrinkK` (Standard 500).
  Danach monoton fallend erzwingen (laufendes Minimum von links). Mit wenigen Daten bleibt die Annahme
  maßgeblich, mit vielen setzt sich die eigene CTR durch.

### 6.2 Bausteine

| Symbol | Bedeutung | Berechnung |
|---|---|---|
| `I`, `C`, `P` | Impressionen, Klicks, Position (impressionsgewichtet) im Zeitraum | aus `SeoWindowData` |
| `I'`, `P'` | dasselbe im Vorzeitraum | |
| `T(P)` | Zielposition (bewusst vorsichtig) | P ≤ 3 → P · P ≤ 10 → 3 · P ≤ 20 → 5 · P ≤ 30 → 8 · sonst 10 |
| `ΔK` | zusätzliche Klicks pro 28 Tage (Untergrenze: Impressionen auf hinteren Positionen unterschätzen Nachfrage) | `I × max(0, E(T(P)) − C/I)` |
| `V` | Wert pro Klick (€ Rohertrag) | `V = (G_p + k_v · V_s) / (C_p + k_v)`, `G_p`/`C_p` = organischer Rohertrag und GSC-Klicks der Seite in 90 Tagen, `V_s = G_s / C_s` Seiten-übergreifend, `k_v = valueShrinkK` (30). Ohne jeden organischen Umsatz: **Klick-Modus**, `V = 1`, Score-Einheit „Klicks“ |
| `w` | Kaufabsicht | transactional 1,0 · commercial 0,75 · local 0,6 · unknown 0,5 · informational 0,25 · competitor 0,1 · brand → **kein Kandidat** (eigene Liste „Marken-Nachfrage“) |
| `f(P)` | Machbarkeit | P ≤ 3: 0,5 · ≤ 10: 0,85 · ≤ 20: 0,75 · ≤ 30: 0,55 · ≤ 50: 0,3 · > 50: 0,12 |
| `τ` | Trend | `clamp(1 + 0,5 · log2((I + 10) / (I' + 10)) + 0,05 · clamp(P' − P, −5, 5), 0,6, 1,5)`; ohne Vorzeitraum 1 |
| `λ` | vorhandene Zielseite | passende, indexierbare Seite in der Sprache der Suche, Seitentyp passt zur Absicht: 1,0 · Seite existiert, aber generisch (Startseite) oder falsche Sprache: 0,8 · Zielseite `noindex`/nicht in Sitemap: 0,5 · keine passende Seite: 0,6 |
| `κ` | Datensicherheit | `min(1, sqrt(I / 50))` |
| `e` | Aufwand | S = 1 · M = 2 · L = 4 (aus dem Aktionstyp, §8.1) |

### 6.3 Formel

```
EV    = ΔK × V × w × f(P) × τ × λ × κ          // erwarteter Zusatz-Rohertrag (bzw. Klicks) pro 28 Tage – Schätzung
Score = round(100 × (1 − exp(−(EV / e) / s)))   // s = scoreScaleEur (25 €) bzw. scoreScaleClicks (5)
```

Score 0–100, monoton in `EV`, sättigt nach oben (ein Riesen-Keyword verdrängt nicht alles). Der Score ist eine
**Rangfolge**, keine Umsatzprognose; im UI steht `EV` mit dem Zusatz „geschätzt“ und allen Bausteinen im Tooltip.

**Zusatzregel „Verlust-Schutz“** (`protect`): Seite mit organischem Umsatz in 90 Tagen und `C < C'`:
`EV_risk = (C' − C) × V`, gleicher Score-Mechanismus, Aufwand S (prüfen, was sich geändert hat).

### 6.4 Rechenbeispiel (synthetische Zahlen, **keine echten Daten**)

I = 400, C = 2, P = 14,2, I' = 250, P' = 17,0; Annahme E(5) = 0,06; organisch V_s = 2,00 €/Klick, Seite ohne eigene
Bestellung (G_p = 0, C_p = 10) → V = (0 + 30 · 2,00) / 40 = 1,50 €. Absicht transaktional (w = 1), f = 0,75,
τ = 1 + 0,5 · log2(410/260) + 0,05 · 2,8 = 1,4686, λ = 1, κ = 1.
ΔK = 400 · (0,06 − 0,005) = 22 → EV = 22 · 1,5 · 1 · 0,75 · 1,4686 = 36,35 € → Aktion `content-links` (M, e = 2)
→ Score = round(100 · (1 − e^(−18,17/25))) = **52**. Dieses Beispiel ist ein Unit-Test.

---

## 7. Analysen (rein, `src/lib/seo/analysis.ts` u. a.)

### 7.1 Normalisierung (`src/lib/seo/normalize.ts`)
- `normalizeQuery(q)`: trim, Kleinbuchstaben (`toLocaleLowerCase`), Mehrfach-Leerzeichen → eines, NFC.
- `normalizePagePath(url)`: Host weg (Host merken: `blumora.at`, `www.blumora.at`, `bloomery.at` → Flag „Altdomain“),
  Query/Fragment weg, Prozent-Dekodierung, abschließender `/` weg (außer `/`).
- `pageLocale(path)`: erstes Segment ∈ `LOCALES` (außer `de`) → Sprache, sonst `de`. `pageKind(path)`: über
  `pageTypeFromPath` (home/product/category/occasion/landing/…).
- `countryIso3(v)`: `aut`/`AUT`/`Austria`/`Österreich` → `AUT` (kleine Tabelle EN/DE-Namen der häufigen Länder; unbekannt → Rohwert).

### 7.2 Keyword-Tracking und Ranking-Änderungen
- Beobachtete Keywords (`seo-keywords`): Start mit den acht Inhaber-Keywords aus dem Kontext
  (`flower delivery vienna austria`, `flowers delivery vienna`, `flower delivery vienna`,
  `same day flower delivery vienna`, `blumen bestellen wien`, `blumenversand wien`, `blumen online bestellen wien`,
  `blumenabo wien`) mit `source: "owner"` und Ziel-URL aus `KEYWORD-MAPPING.md`; dazu ein
  `SeoManualSnapshot` vom 2026-12-03 mit den genannten Durchschnittspositionen (24,4 · 31,6 · 35,1 · 40,5 · 58,6 ·
  66,3 · 76,2 · 13,8) und Indexierungszahlen (2.646 / 1.899 / 753 / 540, 3.080 Impressionen, 88 Klicks, 257 externe
  Links). Seed per Code-Standard, **nur wenn die Dokumente fehlen** (Laufzeitdaten, keine Content-Migration).
- Je Keyword: Position/Impressionen/Klicks/CTR für 7/28/90 Tage und Vorzeitraum, CTR vs. erwartet, **Ziel-URL vs.
  tatsächlich meist-impressionierte URL** (Abweichung = Hinweis), Wochenverlauf (API) bzw. Snapshot-Punkte.
- `rankingChanges(cmp)`: Gewinner/Verlierer (beide Zeiträume `I ≥ 10`, sortiert nach ΔP), **neu** (`I' = 0`),
  **weg** (`I = 0`, `I' ≥ 10`). Marken-Suchen (inkl. Altmarke) in eigener Box „Marken-Nachfrage“.
- Ein Klick „beobachten“ legt aus jeder Suchanfrage ein Keyword an (Admin-Daten, keine Live-Änderung).

### 7.3 Landingpage-Performance
`landingPerformance(window, organic)`: je Seite Klicks, Impressionen, CTR, Position, Top-5-Suchanfragen (wenn
Kombidaten), organische Bestellungen/Umsatz/Rohertrag (Join über `normalizePagePath(order.analytics.landing)`),
Umsatz pro Klick, Sprache, Seitentyp, in Sitemap ja/nein.

### 7.4 Quick Wins
`quickWins(rows, cfg)`: Nicht-Marke, `minPosition ≤ P ≤ maxPosition` (8–30), `I ≥ minImpressions` (20/28 Tage),
sortiert nach Score. Zweite Gruppe „knapp dahinter“ (30 < P ≤ 40) ohne Aufgaben-Erzeugung.
Beispiel aus den Inhaber-Daten: nur `flower delivery vienna austria` (24,4) und `blumenabo wien` (13,8) liegen im
Fenster – letzteres zielt auf `/blumen-abo` (heute `noindex`, Abo deaktiviert) → Aktion `indexability` mit Vermerk
„Inhaber-Entscheidung“, kein Content-Auftrag.

### 7.5 Kannibalisierung
`cannibalisation(queryPages, cfg)`: Suchanfrage mit ≥ 2 Seiten, die je ≥ `minShare` (10 %) der Impressionen der
Anfrage und ≥ `minImpressions` (10) haben.
- **Sprachvarianten** (gleiche Seite, andere Sprachpräfixe, z. B. `/blumenversand-wien` vs. `/en/send-flowers-vienna`
  ist **keine** Sprachvariante, `/produkt/x` vs. `/en/product/x` schon) → eigene Kategorie „hreflang prüfen“.
- Schwere = `I_q × (1 − Anteil der stärksten Seite)`.
- Vorschlag primäre URL: Ziel-URL des beobachteten Keywords, sonst Seite mit den meisten Klicks, dann beste Position.
- Mit API-Tagesdaten zusätzlich „Wechsel“: Anzahl Tage, an denen die stärkste Seite wechselt.
- Bekannter Kandidat laut KEYWORD-MAPPING: `blumenversand wien` → `/` und `/blumenversand-wien`.

### 7.6 Länder und Sprachen
`countryLanguageMatrix(countryPages, orders)`: Land × Seitensprache; Umsatz je `order.locale`.
Hinweise: (a) Land mit Impressionen überwiegend auf DE-Seiten, obwohl eine passende Sprachversion live ist
(hreflang prüfen); (b) Sprachversion mit Impressionen, aber 0 Klicks über 28 Tage (Snippet in der Sprache prüfen);
(c) Sprache mit Bestellungen, aber ohne organische Impressionen (Nachfrage kommt aus anderen Kanälen).

### 7.7 Indexierungs-Übersicht (ohne Index-API)
`indexingOverview(sitemapUrls, windowPages90, manual, inspections)`:
- `S` = Sitemap-URLs (aus `src/app/sitemap.ts`), `G` = Seiten mit ≥ 1 Impression in 90 Tagen.
- Eimer: **S ∩ G** „sicher indexiert“ · **S \ G** „unklar: nicht indexiert oder ohne Sichtbarkeit“ ·
  **G \ S** „sichtbar, aber nicht in der Sitemap“ (fängt z. B. die fremdsprachigen Themenseiten, die laut
  KEYWORD-MAPPING fehlen) · Altdomain-URLs.
- Tabelle je Sprache × Seitentyp: Anzahl Sitemap, davon mit Impressionen, Anteil.
- Inhaber-Stichtagswerte aus dem Seiten-Bericht (Verlauf), optional URL-Prüfungs-Stichprobe mit `coverageState`,
  `lastCrawlTime`, Canonical-Abweichung (`googleCanonical ≠ userCanonical`).

### 7.8 Organische Bestellungen und Umsatz (`src/lib/seo/organic.ts`)
- `isOrganicSearch(a?: OrderAnalytics)`: `channel ∈ {google, bing}` **oder** `channel === "referral"` und
  `referrerDomain` passt auf andere Suchmaschinen (`duckduckgo.com`, `ecosia.org`, `search.yahoo.com`/`yahoo.com`,
  `yandex.*`, `startpage.com`, `qwant.com`, `search.brave.com`, `seznam.cz`). Heute ordnet `classifyChannel` diese
  als `referral` ein (`src/lib/attribution.ts`); das Modul korrigiert das nur für die eigene Auswertung,
  `attribution.ts` bleibt unverändert.
- Grenzen (im UI erklärt): Google Maps/Unternehmensprofil erscheint als `google`; Google-Ads-Klicks ohne `gclid`
  (Auto-Tagging aus) würden als organisch zählen – seit 2026-12-03 relevant (offene Aktion E-4).
- `organicMetrics(orders, from, to, cfg)`: bezahlte Bestellungen ohne Testzahlungen, Umsatz − Teilerstattungen,
  Rohertrag (`orderCost`, `deliveryCost`; ohne vollständige Kosten → Umsatz × Seiten-Marge des Zeitraums, sonst
  Umsatz), je Einstiegsseite, je Sprache, Anteil am Gesamtumsatz, Umsatz pro GSC-Klick
  („Bestellungen pro Google-Klick“ – keine echte Conversion-Rate).
- Zusatzspalte „Selbstauskunft Google-Suche/Maps“ aus `order.foundVia`.

### 7.9 Umami
- `umami-api.ts`: `getMetric(type, startAt, endAt, limit, filters?: Record<string, string>)` – Filter werden als
  Query-Parameter angehängt (z. B. Referrer = google). Die genauen Filter-Namen hängen von der Umami-Version ab
  → beim ersten Einsatz gegen die echte API prüfen; antwortet Umami nicht wie erwartet, liefert die Funktion `null`
  und der Tab zeigt die Spalte nicht.
- Anzeige: Google-Besuche je Einstiegsseite (Umami) neben GSC-Klicks; Verhältnis als „Zustimmungs-Quote
  (Näherung)“. ChatGPT/Instagram bleiben im Analytics-Tab „Marketing“ – hier nur ein Verweis.

---

## 8. Aufgabenliste (`src/lib/seo/tasks.ts`)

### 8.1 Aktionstyp je Kandidat (`suggestAction`, feste Reihenfolge)
1. Zielseite `noindex`, nicht in Sitemap oder laut Stichprobe nicht indexiert → `indexability` (S)
2. Kannibalisierung erkannt → `cannibalisation` (M)
3. Suchsprache ≠ Seitensprache und passende Sprachversion existiert → `language` (M)
4. Absicht transaktional/commercial, keine passende Seite (`λ = 0,6`) → `target-page` (L) –
   **Hinweis im UI: nur anlegen, wenn die Seite eigenständigen Nutzen hat; keine Doorway-/Massen-Seiten**
5. P ≤ 10 und CTR < 0,6 × E(P) → `snippet` (S)
6. P ≤ 30 → `content-links` (M)
7. sonst nur „beobachten“ (keine Aufgabe)

Sprache der Suche: Sprache der rankenden Seite; bei `de`/`en` zusätzlich Wortlisten-Erkennung; nicht-lateinische
Schrift (Kyrillisch, Arabisch) nur als Hinweis, nicht als sichere Sprache.

### 8.2 Bündeln, IDs, Status
- Eine Aufgabe pro **(Aktionstyp, Zielseite)** mit allen zugehörigen Suchanfragen; Score = höchster Einzelscore +
  10 % der übrigen (gedeckelt 100). Stabile ID = `seo-` + kurzer Hash aus Typ + Seitenpfad.
- Inhalt: Titel („Snippet für `/en` überarbeiten“), Begründung mit Zahlen (Position, Impressionen, CTR vs. erwartet,
  Trend, Umsatz der Seite), betroffene Suchanfragen, Aufwand, Link in den Admin-Editor (Themenseite, Produkt,
  Kategorie, Anlass, Startseite, Einstellungen-SEO) und Verweis auf das passende Kapitel in `docs/seo/*.md`.
- Status in `seo-tasks`: `open` → `doing` → `done` / `dismissed`. Bei `done` wird eine Baseline gespeichert; nach
  28 Tagen zeigt die Aufgabe „vorher/nachher“ (Klicks, Impressionen, Position, organischer Umsatz der Seite).
  `dismissed` taucht nur wieder auf, wenn der Score um ≥ 20 Punkte über `dismissedScore` steigt.
- Server Actions (`src/app/admin/seo/actions.ts`, jeweils `requireAdmin()`): `setSeoTaskStatus`, `addSeoKeyword`,
  `removeSeoKeyword`, `saveSeoConfig`, `saveSeoManualSnapshot`, `deleteSeoImport`, `runSeoSync` (nur API-Modus).

---

## 9. Dateien

| Datei | Art | Inhalt |
|---|---|---|
| `src/lib/seo/types.ts` | rein | Typen §5 |
| `src/lib/seo/config.ts` | rein | `DEFAULT_SEO_CONFIG`, `mergeSeoConfig` |
| `src/lib/seo/normalize.ts` | rein | §7.1 |
| `src/lib/seo/csv-import.ts` | rein | `detectGscTable`, `parseGscNumber`, `parseGscCsv`, `buildCsvImport` |
| `src/lib/seo/shards.ts` | rein | `encodeShard`, `decodeShard`, `replaceDays` (idempotent) |
| `src/lib/seo/aggregate.ts` | rein | `buildWindow`, `windowFromCsv`, `windows(lastDate, days)`, `compare` |
| `src/lib/seo/ctr-curve.ts` | rein | §6.1 |
| `src/lib/seo/intent.ts` | rein | `classifyIntent(query, cfg)` |
| `src/lib/seo/score.ts` | rein | §6 |
| `src/lib/seo/analysis.ts` | rein | §7.2–7.7 |
| `src/lib/seo/organic.ts` | rein | §7.8 |
| `src/lib/seo/tasks.ts` | rein | §8 |
| `src/lib/seo/jwt.ts` | `server-only` | Service-Account-JWT + Token-Cache |
| `src/lib/seo/gsc-api.ts` | `server-only` | `gscConfigured()`, `querySearchAnalytics`, `listSitemaps`, `inspectUrl`; ohne Env `null` |
| `src/lib/seo/sync.ts` | `server-only` | täglicher Sync, Backfill, URL-Stichprobe |
| `src/lib/seo/load.ts` | `server-only` | lädt alles über `cms.ts` (+ `sitemap()`, Bestellungen, Landingpages aller Sprachen, Umami) und baut die Analyse |
| `src/lib/cms.ts` | Ergänzung | typisierte Zugriffe auf die Dokumente §5.1 |
| `src/lib/analytics-dashboard.ts` | Ergänzung | `isTestOrder` exportieren (unverändertes Verhalten) |
| `src/lib/umami-api.ts` | Ergänzung | optionale `filters` |
| `src/app/admin/seo/page.tsx` | Server Component | Tabs §4 |
| `src/app/admin/seo/actions.ts` | Server Actions | §8.2 |
| `src/app/admin/seo/import/route.ts` | Route (Admin) | CSV-Upload §3.2 |
| `src/components/admin/seo/*` | klein, ggf. Client | Upload-Formular mit Vorschau/Spaltenzuordnung, Status-Select |
| `src/components/admin/admin-shell.tsx` | Ergänzung | Nav-Eintrag |
| `src/app/api/cron/seo-sync/route.ts` | Route | `authorizeCron`, dann `runDailySync()`; ohne GSC-Env `skipped` |
| `netlify/functions/cron-seo-sync.mts` | Netlify | täglich, z. B. `"41 6 * * *"` |
| `.env.example`, `docs/seo/SEO-MODUL.md`, `docs/ANALYTICS.md` (Verweis), `docs/ADMIN.md` (Tab-Beschreibung) | Doku | |

**Nicht berührt:** Checkout, Warenkorb, Zahlungen, `src/lib/orders.ts`, Kurier, öffentliche Seiten, Sitemap,
Inhalte, `attribution.ts`.

---

## 10. Unit-Tests (`tests/unit/seo-*.test.ts`)

- `seo-csv-import`: EN-Kopf `Top queries,Clicks,Impressions,CTR,Position` mit `2.86%`; DE-Zahlen `2,86 %`, `1.234`;
  BOM; Anführungszeichen mit Komma im Feld; Erkennung Queries/Pages/Countries/Devices/Dates/Filters; Vergleichs-Export
  → zwei Zeiträume; unbekannte Kopfzeile → Fehler mit Spaltenliste; Zeitraum aus `Dates.csv`; > 5 MB abgelehnt.
- `seo-normalize`: `https://blumora.at/en/flowers/rosen?x=1#a` → `/en/flowers/rosen`; `https://blumora.at/` → `/`;
  `bloomery.at` als Altdomain; `%C3%BC` dekodiert; `pageLocale` für `/bks/…`, `/blumen`; `Österreich`/`aut` → `AUT`.
- `seo-ctr-curve`: Annahme monoton fallend; Interpolation (Position 1,5); Shrinkage (k) mit eigenen Daten;
  Monotonie erzwungen; Marken-Suchen ausgeschlossen.
- `seo-intent`: `blumen bestellen wien`, `flower delivery vienna austria` → transactional; `rosen bedeutung` →
  informational; `blumora` → brand; `bloomery wien` → brand (Altmarke); `rosen wien` → commercial; unbekannte
  Schrift → unknown.
- `seo-score`: Rechenbeispiel §6.4 = 52; `ΔK = 0`, wenn CTR ≥ erwartet; monoton in Impressionen; Marke kein Kandidat;
  informational < transactional; Trend hoch > flach; `noindex`-Ziel → λ 0,5 und Typ `indexability`; L-Aufwand senkt
  den Score; 0 ≤ Score ≤ 100; Klick-Modus ohne organischen Umsatz; deterministisch.
- `seo-analysis`: Quick-Win-Fenster und Mindest-Impressionen; Kannibalisierung (2 Seiten ≥ 10 %), Sprachvarianten
  getrennt, Ziel-URL-Vorrang; Gewinner/Verlierer/neu/weg; Positions-Aggregation impressionsgewichtet;
  Indexierungs-Eimer S∩G, S\G, G\S.
- `seo-organic`: Google/Bing/DuckDuckGo-Referral organisch, Instagram nicht; Testzahlungen raus; Teilerstattung;
  Join über Einstiegsseite mit Sprachpräfix; Rohertrag-Fallback.
- `seo-tasks`: Bündelung je Seite; stabile IDs; Status bleibt beim Neuberechnen; Baseline bei `done`; `dismissed`
  kommt erst bei +20 Punkten zurück.
- `seo-shards`: Kodierung hin und zurück; erneuter Sync desselben Tages ersetzt statt verdoppelt.
- `seo-jwt`: Schlüsselpaar im Test mit `generateKeyPairSync` erzeugen, JWT signieren und verifizieren, Claims
  (`iss`, `scope` = readonly, `aud`, `exp = iat + 3600`); Base64- und Roh-JSON in der Env erkannt.
- `seo-gsc-api` (fetch gemockt): `sc-domain:blumora.at` korrekt kodiert; Body mit `rowLimit 25000`, Paging bis
  < 25000; ohne Env kein fetch; 403 → verständlicher Fehler ohne Body im Log.
- `netlify-cron`: `cron-seo-sync` läuft täglich.

Gate wie immer: `npx tsc --noEmit && npx eslint . --max-warnings=0 && npm run test:unit && npx next build`;
E2E: Admin-Smoke-Test `/admin/seo` lädt mit leerem Datenbestand (CSV-Modus) und nach einem Fixture-Import.

---

## 11. Reihenfolge

| Phase | Inhalt | Aufwand |
|---|---|---|
| 1 | Typen, Normalisierung, CSV-Import + Route, `cms.ts`-Zugriffe, Seed Inhaber-Werte, Tabs `daten`, `suchanfragen`, `seiten` | M |
| 2 | CTR-Kurve, Absicht, Score, Quick Wins, Kannibalisierung, Aufgabenliste mit Status | M |
| 3 | Organischer Umsatz, Umami-Filter, Länder/Sprachen, Indexierungs-Übersicht | M |
| 4 | API: JWT, Client, Sync + Backfill, Cron, Sitemap-Status, optional URL-Stichprobe | M |
| 5 | GEO-Report als Tab `ki` (GEO.md §8) | M |

**Vor** den On-Page-Änderungen aus ONPAGE/INTERNAL-LINKING/INTERNATIONAL live gehen: Baseline-Export aus Search
Console ziehen (E-2), sonst ist der Effekt später nicht messbar.

---

## 12. Externe Aktionen und offene Fragen

| # | Aktion |
|---|---|
| E-1 | Google Cloud: Projekt anlegen, **Google Search Console API** aktivieren, Service Account erstellen, JSON-Schlüssel erzeugen. In Search Console die `client_email` als Nutzer (Berechtigung „Eingeschränkt“ genügt für Lesen) zur Property `blumora.at` hinzufügen. In Netlify `GSC_SERVICE_ACCOUNT_JSON` (als Secret) und `GSC_SITE_URL` setzen. Schlüssel nie ins Repo. |
| E-2 | Sofort (ohne API): Leistung → letzte 3 Monate exportieren und „letzte 28 Tage vs. vorherige 28 Tage“ exportieren → im Admin importieren = Baseline. Zusätzlich für `/`, `/en`, `/blumenversand-wien` je Seite die Suchanfragen exportieren (Kannibalisierung). |
| E-3 | Einen deutschen und einen englischen Export bereitstellen, um die Kopfzeilen-Aliase (§3.2) zu bestätigen. |
| E-4 | Google Ads: Auto-Tagging (`gclid`) prüfen – sonst zählen Ads-Klicks seit 2026-12-03 als „Google (organisch)“. |
| E-5 | Domain-Property `bloomery.at` in Search Console (siehe OFFPAGE.md) – Impressionen/Klicks der Altdomain beobachten, bis sie auslaufen. |
| E-6 | Optional Google-Unternehmensprofil-Link mit `utm_campaign=gbp` versehen, damit Maps-Besuche von der Websuche trennbar werden (Kanal bleibt `google`, Kampagne unterscheidet). |
| O-1 | Rohertrag statt Umsatz als Wertbasis (Standard) – einverstanden? Ohne vollständige Floristen-Budgets fällt das Modul auf Umsatz × Marge zurück. |
| O-2 | Mitbewerber-Markennamen für `competitorTerms` (nur zur Herausfilterung, keine Seiten darauf). `[…]` |

## 13. Nicht tun

- Keine automatischen Änderungen an Seiten, Titles, Sitemap, robots, hreflang oder Inhalten.
- Keine Schreib-Scopes, keine Sitemap-Einreichung und keine Index-Anträge über die API.
- Keine Seiten-Vorschläge aus Kombinatorik (Bezirk × Anlass × Sprache); `target-page` immer mit Doorway-Hinweis.
- Keine Branchen-CTR oder Suchvolumen als Tatsache; keine „Ranking-Prognosen“.
- Keine Kundendaten, Einkaufspreise oder Partnerdaten in Exporten des Moduls oder im Repo.

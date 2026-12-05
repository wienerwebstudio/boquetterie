# SEO-Dashboard im Admin (`/admin/seo`, „SEO & KI“)

Stand 2026-12-05. Plan und Herleitung: [`docs/seo/SEO-MODUL.md`](./seo/SEO-MODUL.md). Diese Datei beschreibt, was
gebaut ist, wie man es einrichtet und bedient.

**Ziel:** zeigen, wo **profitable organische Bestellungen** am schnellsten wachsen können, und daraus eine
priorisierte Aufgabenliste machen. Die Zahl indexierter URLs ist kein Ziel.

**Grundsätze**

- **Nur lesend.** Das Modul ändert keine Live-Seite, keine Inhalte, keine Sitemap und nichts in Search Console.
  Es schreibt nur eigene Laufzeitdaten (`data`-Dokumente über `src/lib/cms.ts`). Jede Aufgabe verlinkt in den
  passenden Admin-Editor, die Änderung macht ein Mensch.
- **Keine erfundenen Zahlen.** Keine Suchvolumen, keine Branchen-CTR als Tatsache. Die erwartete CTR je Position
  ist als **Annahme** beschriftet und wird mit eigenen Daten nachgeschärft. Der Score ist eine Rangfolge, keine
  Umsatzprognose.
- **Env-aktiviert mit Fallback:** Ohne Google-Zugang läuft alles über den **CSV-Import**. Mit Service-Account
  kommen die Daten täglich über die Search Console API (nur Lese-Scope).
- Keine Content-Migration (keine Inhalte betroffen), keine neuen i18n-Schlüssel (Admin ist deutsch).

## 1. Tabs

| Tab (`?tab=`) | Inhalt |
|---|---|
| `aufgaben` (Standard) | Aufgaben je (Aktion, Seite) mit Score, Begründung, Suchanfragen, Aufwand, Link in den Admin-Editor und das passende `docs/seo`-Kapitel. Status offen / in Arbeit / erledigt / verworfen mit Notiz. Bei „erledigt“ wird eine Baseline gespeichert; nach 28 Tagen erscheint der Vorher/Nachher-Vergleich. Verworfene Aufgaben kommen erst bei +20 Punkten zurück. |
| `suchanfragen` | Beobachtete Keywords (Start: die acht Inhaber-Keywords mit Ziel-URL aus `KEYWORD-MAPPING.md` und dem Stichtag 2026-12-03): Inhaber-Position, Position/Impressionen/Klicks/CTR, erwartete CTR, Ziel-URL vs. rankende URL. Gewinner, Verlierer, neu, weg und Marken-Nachfrage (blumora/bloomery getrennt). Alle Suchanfragen (Top 150). |
| `quick-wins` | Position 8–30 und ≥ 20 Impressionen (einstellbar), nach Score; Gruppe „knapp dahinter“ zur Anzeige. Score-Bausteine im Tooltip. |
| `seiten` | Landingpages: Klicks, Impressionen, CTR, Position, Top-Suchanfragen, organische Bestellungen, Umsatz, Rohertrag, Umsatz pro Google-Klick, in Sitemap ja/nein. |
| `kannibalisierung` | Suchanfragen mit ≥ 2 eigenen URLs (je ≥ 10 % und ≥ 10 Impressionen). Sprachvarianten derselben Seite als „hreflang prüfen“. Vorschlag primäre URL = Ziel-URL des Keywords, sonst meiste Klicks. Im API-Modus Spalte „Tageswechsel“: wie oft die stärkste URL von einem Tag mit Daten zum nächsten wechselte (viele Wechsel = Google ist unentschieden). Ohne Suchanfrage × Seite eine Anleitung statt leerer Liste. |
| `laender` | Land × Sprachversion (API) bzw. Länder-Summen (CSV), Hinweise (Land landet auf DE-Seiten trotz live Sprachversion; Sprachversion mit Impressionen ohne Klicks; Sprache mit Bestellungen ohne organische Impressionen); organischer Umsatz je Bestell-Sprache. |
| `indexierung` | Sitemap (indexierbare URLs, gleiches Gate wie robots-Meta) gegen Seiten mit Impressionen: S∩G, nur Sitemap, sichtbar aber nicht in der Sitemap; Tabelle Sprache × Seitentyp; Sitemap-Status (API); URL-Prüfungs-Stichprobe (optional); Inhaber-Stichtagswerte erfassen. |
| `umsatz` | Organische Bestellungen, Umsatz, Rohertrag, Anteil, Umsatz pro Google-Klick mit Vorzeitraum, nach Einstiegsseite; Selbstauskunft „Google-Suche/Maps“; Hinweis zum Google-Ads-Auto-Tagging. |
| `daten` | Datenquelle und Sync-Status, „Jetzt synchronisieren“ (API), CSV-Upload und Importliste, CTR-Kurve (Annahme vs. eigene Daten), Einstellungen (Marke, Altmarke, Mitbewerber, Schwellen, Wertbasis, CTR-Annahme). |
| `ki` | GEO-Report (KI-Crawler, llms.txt, Fakten je Sprache, Bestellungen aus KI-Assistenten), siehe `docs/seo/GEO.md` §8. |

Zeitraum `?range=7|28|90` (nur API-Modus; Vergleich immer mit dem gleich langen Vorzeitraum). Im CSV-Modus ist
der Zeitraum der Export-Zeitraum.

## 2. Datenquellen

| Modus | Aktiv, wenn | Liefert |
|---|---|---|
| **API** | `GSC_SERVICE_ACCOUNT_JSON` + `GSC_SITE_URL` gesetzt und ein Sync ist gelaufen | Tagessummen, Suchanfrage × Seite, Land × Seite (bis 25.000 Zeilen je Abfrage, 16 Monate), Sitemap-Status, optional URL-Prüfung |
| **CSV** | immer | Search Console → Leistung → Exportieren (Queries, Pages, Countries, Devices, Dates, Filters); höchstens Top 1.000 je Tabelle, keine Kombination Suchanfrage × Seite |
| **Inhaber-Werte** | im Tab Indexierung erfassen | Stichtagswerte (Positionen, Indexierung, Impressionen, Klicks, externe Links) |
| **Bestellungen** | immer | bezahlte Bestellungen ohne Testzahlungen, mit Kanal und Einstiegsseite (`order.analytics`) |

Search-Console-Daten sind in US-Pazifikzeit, Bestellungen in Wiener Zeit (Versatz 9 Std., für 7/28/90 Tage
vernachlässigbar).

## 3. Einrichtung Search Console API (einmalig, extern)

1. Google Cloud: Projekt anlegen (oder vorhandenes nutzen), **Google Search Console API** aktivieren.
2. IAM → Service Accounts → anlegen → Schlüssel → **JSON** herunterladen. Die Datei nie ins Repo legen.
3. Search Console → Property `blumora.at` → Einstellungen → Nutzer und Berechtigungen → die `client_email` des
   Service-Accounts mit Berechtigung **„Eingeschränkt“** hinzufügen (Lesen genügt).
4. Netlify → Project configuration → Environment variables:
   - `GSC_SERVICE_ACCOUNT_JSON` = Inhalt der JSON-Datei (einzeilig oder Base64), als **Secret**, Scope Functions/Runtime.
   - `GSC_SITE_URL` = `sc-domain:blumora.at` (Domain-Property) bzw. `https://blumora.at/` (URL-Präfix, mit Schrägstrich).
   - optional `GSC_SYNC_DAYS` (Standard 5), `GSC_URL_INSPECTION_DAILY` (Standard 0 = aus; Kontingent 2.000/Tag).
5. Neu deployen, dann Admin → SEO & KI → Daten → „Jetzt synchronisieren“. Danach läuft der Sync täglich
   (`netlify/functions/cron-seo-sync.mts`, 06:41 UTC, braucht `CRON_SECRET` wie die anderen Crons).

Fehlermeldungen zeigen nur HTTP-Status und API-Pfad. 401/403 heißt fast immer: Service-Account ist in Search
Console noch nicht als Nutzer eingetragen.

**Sync** (`src/lib/seo/sync.ts`): (1) Tagessummen der letzten 16 Monate (eine Abfrage), (2) die letzten
`GSC_SYNC_DAYS` finalen Tage Suchanfrage × Seite und Land × Seite **ersetzen** (idempotent; Lücken seit dem
letzten Lauf werden bis 31 Tage geschlossen), (3) Backfill ein Monat pro Lauf bis 16 Monate oder bis zum ersten
Tag mit Daten, (4) Sitemap-Status, (5) optional URL-Prüfung aus „in der Sitemap, ohne Impressionen“.
Ohne Env antwortet `/api/cron/seo-sync` mit `{ ok: true, skipped: "no-gsc" }` und ruft nichts auf.

## 4. CSV-Import (sofort nutzbar)

Admin → SEO & KI → Daten → CSV-Import (Route `POST /admin/seo/import`, Admin-Cookie, gleiche Herkunft, max. 5 MB).

- ZIP aus Search Console entpacken, alle CSV-Dateien gemeinsam hochladen. Der Dateityp wird an der Kopfzeile
  erkannt (Englisch und Deutsch). Unbekannte Kopfzeilen werden mit Spaltenliste abgewiesen, es wird nichts geraten.
- Zahlen in beiden Formaten (`1,234` / `1.234`, `2.86%` / `2,86 %`, `12.3` / `12,3`).
- Zeitraum aus `Dates.csv`, sonst Pflichtfelder „von/bis“.
- **Vergleichs-Export** („Datum → Vergleichen“): ergibt zwei verknüpfte Zeiträume; ohne `Dates.csv` den
  Vergleichszeitraum im Formular angeben.
- **Suchanfrage × Seite ohne API:** in Search Console „Seite = …“ filtern, Suchanfragen exportieren und beim Import
  die Seite angeben (z. B. `/`, `/blumenversand-wien`, `/en`). Andere Tabellen dieses gefilterten Exports werden
  ignoriert. Alternativ eine Looker-Studio-Tabelle mit Spalten Suchanfrage + Landingpage.
- Gleicher Zeitraum = ein Snapshot: neue Tabellen ersetzen alte, Suchanfrage × Seite wird je Seite ersetzt.
  Höchstens 12 Zeiträume werden behalten; Import löschbar.

## 5. Score und Aufgaben

Formel und Tabellen: `docs/seo/SEO-MODUL.md` §6 (umgesetzt in `src/lib/seo/score.ts`, Rechenbeispiel §6.4 = 52
ist ein Unit-Test).

```
ΔK    = I × max(0, E(T(P)) − C/I)                 zusätzliche Klicks (Untergrenze)
V     = (G_p + 30 · V_s) / (C_p + 30)              Wert pro Klick aus organischem Rohertrag (Klick-Modus: V = 1)
EV    = ΔK × V × w × f(P) × τ × λ × κ             geschätzter Zusatz-Rohertrag pro Zeitraum
Score = round(100 × (1 − exp(−(EV / e) / s)))      e = Aufwand S/M/L = 1/2/4, s = 25 € bzw. 5 Klicks
```

- `E` = erwartete CTR: Startannahme (Tab Daten, editierbar) je Positions-Eimer mit eigenen Nicht-Marken-Daten
  geschrumpft (k = 500 Impressionen), monoton fallend.
- `λ` (Zielseite): passt 1,0 · Startseite/anderer Typ, falsche Sprache oder rankende Seite unbekannt 0,8 ·
  keine passende Seite laut Mapping 0,6 · Ziel nicht in der Sitemap / laut URL-Prüfung nicht indexiert 0,5.
- Wertzeitraum: API 90 Tage, CSV der aktuelle Export-Zeitraum. Ohne organischen Umsatz → **Klick-Modus**.
- Marken-Suchen (blumora, bloomery) sind nie Kandidaten.
- **Aktion** in fester Reihenfolge: Indexierbarkeit → Kannibalisierung → Sprachversion → Zielseite fehlt
  (nur wenn ein Keyword „neu nötig“ markiert ist; immer mit Doorway-Hinweis, nie automatisch) → Snippet
  (P ≤ 10 und CTR < 0,6 × erwartet) → Inhalt & interne Links (P ≤ 30) → sonst nur beobachten.
- **Verlust-Schutz:** Seite mit organischem Umsatz verliert Klicks → eigene Aufgabe (Aufwand S).
- Eine Aufgabe je (Aktion, Seite); Score = höchster Einzelscore + 10 % der übrigen (max. 100); stabile ID aus
  einem Hash von Aktion und Seite. Ohne bekannte Seite (CSV ohne Seiten-Export) wird je Suchanfrage gebündelt.

## 6. Organischer Umsatz

`src/lib/seo/organic.ts`: Kanal Google/Bing **oder** Verweis von DuckDuckGo, Ecosia, Yahoo, Yandex, Startpage,
Qwant, Brave, Seznam, Baidu, Naver (heute in `classifyChannel` „Andere Website“; `attribution.ts` bleibt
unverändert). Bezahlt, ohne Testzahlungen (`isTestOrder`), Umsatz minus Teilerstattungen. Rohertrag = Umsatz −
Floristen-Budget − Lieferkosten; fehlen Kosten, Umsatz × Marge des Zeitraums (sonst Umsatz). Join über
`order.analytics.landing` (normalisiert, `/de/x` = `/x`).

Grenzen: Google Maps/Unternehmensprofil zählt als Google. Ads-Klicks ohne `gclid` (Auto-Tagging aus) würden als
organisch zählen – das Modul warnt, wenn seit dem Kampagnenstart (Standard 2026-12-03) Google-Bestellungen,
aber keine Google-Ads-Bestellungen eingehen.

## 7. Datenmodell (`data`-Dokumente, JSON-Store `data/*.json`, Produktion Tabelle `documents`)

| Dokument | Inhalt |
|---|---|
| `seo-config` | Abweichungen von den Code-Standards (`src/lib/seo/config.ts`) |
| `seo-keywords` | beobachtete Keywords; beim ersten Lesen mit den acht Inhaber-Keywords angelegt |
| `seo-manual-snapshots` | Inhaber-Stichtagswerte; beim ersten Lesen mit 2026-12-03 angelegt |
| `seo-csv-imports` | CSV-Snapshots (max. 12 Zeiträume) |
| `seo-tasks` | nur Zustand der Aufgaben (Status, Notiz, Baseline, Score beim Verwerfen) |
| `seo-gsc-meta` | Sync-Status, letzter finaler Tag, Backfill-Cursor, letzter Fehler (nur Status/Pfad), Sitemap-Status |
| `seo-gsc-daily` | Tagessummen |
| `seo-gsc-qp-YYYY-MM`, `seo-gsc-cp-YYYY-MM` | Monats-Shards Suchanfrage × Seite bzw. Land × Seite, wörterbuch-kodiert |
| `seo-inspections` | URL-Prüfungs-Stichprobe (max. 2.000) |

## 8. Dateien

`src/lib/seo/{types,config,normalize,csv-import,aggregate,shards,ctr-curve,intent,score,analysis,organic,tasks}.ts`
(rein, getestet) · `src/lib/seo/{jwt,gsc-api,sync,load}.ts` (server-only) · `src/lib/cms.ts` (Zugriffe) ·
`src/app/admin/seo/{page.tsx,actions.ts,import/route.ts}` · `src/components/admin/seo/{tabs,geo-report}.tsx` ·
`src/app/api/cron/seo-sync/route.ts` · `netlify/functions/cron-seo-sync.mts`.

Tests: `tests/unit/seo-{csv-import,normalize,score,analysis,organic,tasks,shards,gsc-api,load}.test.ts`,
`netlify-cron.test.ts`.

## 9. Umgebungsvariablen

| Variable | Pflicht | Wirkung |
|---|---|---|
| `GSC_SERVICE_ACCOUNT_JSON` | für API-Modus (Secret) | Service-Account-Schlüssel, Roh-JSON oder Base64 |
| `GSC_SITE_URL` | für API-Modus | `sc-domain:blumora.at` oder `https://blumora.at/` |
| `GSC_SYNC_DAYS` | nein (5) | zurückliegende finale Tage, die täglich ersetzt werden (1–31) |
| `GSC_URL_INSPECTION_DAILY` | nein (0) | URL-Prüfungen pro Tag (Stichprobe, max. 200) |

## 10. Offene Aktionen (extern / Inhaber)

1. **Baseline jetzt ziehen** (vor den On-Page-Änderungen): Leistung → letzte 3 Monate exportieren und
   „letzte 28 Tage vs. vorherige 28 Tage“ exportieren, beides importieren. Zusätzlich für `/`, `/en`,
   `/blumenversand-wien` je Seite die Suchanfragen (Kannibalisierung).
2. Search Console API einrichten (§3).
3. Einen deutschen und einen englischen Export bereitstellen, um die Kopfzeilen-Aliase zu bestätigen.
4. Google Ads: Auto-Tagging (`gclid`) prüfen, sonst zählen Ads-Klicks seit 2026-12-03 als organisch.
5. Optional Domain-Property `bloomery.at` in Search Console, um die Altdomain auslaufen zu sehen.
6. Wertbasis bestätigen (Standard Rohertrag; ohne vollständige Floristen-Budgets Umsatz × Marge).
7. Mitbewerber-Marken für die Herausfilterung eintragen (Tab Daten) `[…]`.

## 11. Nicht umgesetzt (bewusst)

- Spaltenzuordnung von Hand für unbekannte CSV-Kopfzeilen (heute: Abweisung mit Spaltenliste), ZIP-Upload.
- Umami-Filter (Google-Besuche je Einstiegsseite): die Filternamen der Umami-API müssen erst gegen die echte
  API geprüft werden; Analytics → Marketing zeigt Umami weiter ungefiltert.
- Eigener Kanal `other_search` in `attribution.ts` (das Modul korrigiert nur die eigene Auswertung).
- E2E-Smoke-Test `/admin/seo` (Playwright nicht ausgeführt).

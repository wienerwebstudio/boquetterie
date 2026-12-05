# Technischer SEO-Testbericht (Stand 2026-12-05)

Branch `claude/seo-growth-engine`, **noch nicht deployt**. Dieser Bericht nennt nur Ergebnisse, die in den
Protokollen der Umsetzung, der Verifikation und der Review-Korrektur tatsächlich aufgezeichnet sind. Was nicht
gelaufen ist, steht ausdrücklich als „nicht ausgeführt“ da.

## 1. Kurzfassung

| Prüfung | Ergebnis (letzter Lauf, nach den Review-Korrekturen) |
|---|---|
| TypeScript `npx tsc --noEmit` | **bestanden** (Exit 0, keine Ausgabe) |
| ESLint `npx eslint . --max-warnings=0` | **bestanden** (0 Fehler, 0 Warnungen) |
| Unit-Tests `npm run test:unit` | **bestanden**: 102 Testdateien, **997 Tests**, 0 fehlgeschlagen |
| Produktions-Build mit Test-Inhalten | **bestanden** (Exit 0); Produktseite jetzt „SSG, revalidate 1h“ |
| Playwright (alle Projekte: e2e, a11y-desktop, a11y-mobile) | **bestanden**: 104 bestanden, 4 übersprungen, 0 fehlgeschlagen (2,9 min) |
| Produktions-Build mit Repo-Inhalten | **bestanden** in der Verifikation (Exit 0, 3.466 von 3.466 statischen Seiten, keine Warnungen) |
| Live-Prüfungen nach Deploy (curl, Rich-Results-Test, Search Console) | **nicht ausgeführt** – der Branch ist nicht deployt |

Die 4 übersprungenen Playwright-Tests sind die bestehenden Opt-in-Tests für das Stripe Payment Element
(`tests/e2e/stripe-inline.spec.ts`), die nur mit `E2E_STRIPE_UI=1` und erreichbarem Publishable Key laufen.
Diese Skips gab es schon vorher; sie wurden nicht für diesen Lauf eingeführt.

## 2. Verlauf der Läufe

### 2.1 Während der Umsetzung (je Bereich)

In der Umsetzungsphase durften weder `next build` noch Playwright laufen (gemeinsames Build-Verzeichnis). Jeder
Bereich hat TypeScript, ESLint und Vitest ausgeführt:

| Bereich | tsc | ESLint | Unit-Tests (voller Lauf am Ende des Bereichs) |
|---|---|---|---|
| Technik | 4 Fehler, alle in veralteter `.next/types/validator.ts` (s. 2.2); ohne `.next` 0 Fehler | bestanden | 80 Dateien, 753 Tests bestanden; `proxy-seo.test.ts` 3 bestanden |
| Strukturierte Daten / Merchant | dito | bestanden (nach Behebung von 1 Hook-Regel, 1 unnötigem Disable, 2 `any`) | 85 Dateien, 831 Tests bestanden (zuvor 1 Fehler in `price-pending.test.ts`, Erwartung an neue Offer-Form angepasst) |
| International | dito | bestanden | 82 Dateien, 796 Tests bestanden (zuvor 1 Fehler im älteren Express-Migrationstest, behoben) |
| Programmatic / Indexierbarkeit | dito | bestanden | 81 Dateien, 777 Tests bestanden |
| On-Page | dito | bestanden (1 eigene Warnung vorher behoben) | 83 Dateien, 806 Tests bestanden (zuvor 2 Fehler durch eigene Änderungen, behoben) |
| Interne Verlinkung | dito (1 eigener Fehler vorher behoben) | bestanden | 102 Dateien, 996 Tests bestanden (zweimal ausgeführt) |
| GEO | dito | bestanden | 100 Dateien, 965 Tests bestanden |
| Off-Page | dito | bestanden | 101 Dateien, 974 Tests bestanden |
| SEO-Modul | dito | bestanden | 101 Dateien, 976 Tests bestanden |

Die Bereiche liefen nacheinander auf demselben Stand, deshalb wachsen bzw. schwanken die Zahlen.

Zusätzlich lief im Merchant-Bereich ein Skript gegen die Repo-Inhalte: **174 Feed-Einträge (~250 KB)**;
Stichproben `red-rose-bouquet-m` (65,90 €, `?groesse=m`, Größenbild, Versand damals 7,90 €) und
`weihnachtskranz-rot` (49,99 €, Aktionspreis 35,00 €, Zeitraum 2026-12-05T00:00+01:00 bis
2026-12-31T23:59+01:00) sahen korrekt aus. Nach der Review-Korrektur ist der Standard-Versandpreis 20,00 €.

### 2.2 Der bekannte tsc-Fehler

`npx tsc --noEmit` meldete in allen Bereichen 4 Fehler (TS2307), alle in `.next/types/validator.ts`: Verweise
auf Routen eines anderen Branches (`strauss-binden`, `admin/konfigurator`, `api/configurator/*`) aus einem
Build vom 4. Dezember. In `src/` und `tests/` gab es 0 Fehler (mit einer tsconfig ohne `.next` geprüft: Exit 0).
Nach dem frischen Build in der Verifikation verschwand der Fehler: alle weiteren tsc-Läufe endeten mit Exit 0.

### 2.3 Verifikation (gesamter Branch)

| Befehl | Ergebnis |
|---|---|
| `npx tsc --noEmit` | erst 4 Fehler (nur veraltete `.next`); nach dem Neubau von `.next` zweimal Exit 0, 0 Fehler |
| `npx eslint . --max-warnings=0` | Exit 0, 0 Fehler, 0 Warnungen |
| `npm run test:unit` | Exit 0: 102 Dateien, 996 Tests bestanden, 0 fehlgeschlagen |
| `rm -rf .next && CONTENT_OVERLAY_DIR=tests/fixtures/content DATABASE_URL= npx next build` | Exit 0, ohne Fehler oder Warnungen |
| `CI=true CONTENT_OVERLAY_DIR=tests/fixtures/content … npx playwright test --trace off` | Exit 0 in 3,0 min: 108 Tests, 104 bestanden, 4 übersprungen (Stripe-Opt-in), 0 fehlgeschlagen. Im Log nur die bekannten Zeilen „destination stream closed early“ |
| `rm -rf .next && DATABASE_URL= npx next build` (Repo-Inhalte) | Exit 0 in 10,8 s, 3.466 von 3.466 statischen Seiten, keine Fehler oder Warnungen |

Damit liefen auch die in der Umsetzung nur geschriebenen E2E-Tests: `tests/e2e/seo.spec.ts` und der neue Fall
in `tests/e2e/product.spec.ts` (`?groesse=l` wählt Large vor; JSON-LD ProductGroup mit Offer je Größe) gehören
zum Projekt `e2e` (alle `*.spec.ts` unter `tests/e2e`) und waren Teil dieses Laufs mit 0 Fehlschlägen. Das
Protokoll weist keine Einzelergebnisse je Datei aus.

### 2.4 Nach den Review-Korrekturen (letzter Stand)

| Befehl | Ergebnis |
|---|---|
| `npx tsc --noEmit` | Exit 0, keine Ausgabe |
| `npx eslint . --max-warnings=0` | Exit 0, keine Warnungen |
| `npm run test:unit` | 102 Dateien, 997 Tests bestanden |
| `rm -rf .next && CONTENT_OVERLAY_DIR=tests/fixtures/content DATABASE_URL= npx next build` | Exit 0; `/[locale]/produkt/[slug]` als SSG mit revalidate 1h / expire 1y |
| `CI=true CONTENT_OVERLAY_DIR=tests/fixtures/content … npx playwright test --trace off` | Exit 0: 104 bestanden, 4 übersprungen (Stripe-Opt-in), 2,9 min; eine Log-Zeile „destination stream closed early“, kein Test betroffen |
| `curl -sI https://blumora.at/presse` (nur lesend) | HTTP 404 live – Presseseite und Migration sind noch nicht in Produktion |

Der Build mit Repo-Inhalten (3.466 Seiten) wurde nach den Review-Korrekturen **nicht erneut** ausgeführt; der
letzte aufgezeichnete Lauf ist der aus der Verifikation.

## 3. Welche SEO-Prüfungen es jetzt gibt

### 3.1 Unit-Tests (Vitest, laufen bei jedem `npm run test:unit`)

| Datei | Prüft |
|---|---|
| `sitemap.test.ts` | eindeutige absolute URLs ohne Slash; jede Themenseite jeder Sprache genau einmal; reziproke hreflang-Gruppen (BKS als bs/hr/sr, x-default DE); keine Hilfs-, leeren, Abo-Seiten; Rechtstexte nur DE; Bild-URLs; < 50.000 URLs / 50 MB je Datei; Index- und urlset-XML; Sitemap = genau die Gate-indexierbaren Seiten |
| `robots.test.ts` | robots.txt, Zugriff aller KI-/Such-Crawler auf Inhaltsseiten aller Sprachen |
| `metadata.test.ts` | hreflang-Alternativen, `pageMetadata`, `hasFilterParams`, Marke nicht doppelt |
| `seo-jsonld.test.ts`, `seo.test.ts` | JSON-LD-URLs je Sprache; Offer vs. ProductGroup, `?groesse`, MadeToOrder, OutOfStock, Streichpreis, Bewertung nur aus echten Reviews, Organisation (@id, Logo, kein Versand-/Rückgabe-Fallback), Rückgabe nur für Schnittblumen, AboutPage/ContactPage |
| `merchant-feed.test.ts` | Feed-Auswahl, IDs, Preise/Aktionen mit Wiener Zeitzone, Verfügbarkeit, XML-Escaping, EN-Feed, Kategorien, Versand (Standard alle Zonen 20,00 €; „Wien“ 7,90 €; nie zu niedrig) |
| `legacy-host.test.ts`, `proxy-seo.test.ts` | 301 von bloomery.at in einem Sprung, `/api` unberührt, 308 ohne Schleife |
| `landing-hreflang.test.ts` | Slugs existieren, reziproke Sätze, x-default-Regeln |
| `indexability.test.ts` (+ `fixtures/seo-soft-baseline.json`) | jede Gate-Regel; keine harten Fehler bei Live-Themenseiten; Liste dünner Listings; weiche Altlast darf nur sinken |
| `internal-links.test.ts`, `home-topic-links.test.ts` | Themen-Tabelle ↔ Inhalte, Saisonfenster, Klicktiefe ≤ 3 für jede Themenseite, Produktseiten-Module, Empfehlungsabdeckung |
| `seo-onpage.test.ts`, `content-migrations.test.ts` | Migrationen idempotent, Admin-Edits bleiben, Express nur mit Bedingung, DE/EN-Title ≤ 60 / Description ≤ 160 Zeichen |
| `llms.test.ts`, `geo-audit.test.ts`, `faq-tokens.test.ts`, `indexnow.test.ts` | llms.txt-Inhalte, GEO-Report, Zahlarten-Platzhalter, IndexNow (nichts ohne Schlüssel, nur eigene URLs) |
| `press-page.test.ts`, `outreach-*.test.ts`, `partner-badge.test.ts`, `review-links.test.ts` | Presseseite ohne „bloomery“, Outreach-Sperren, Badge ohne Keyword-Anker |
| `seo-{analysis,csv-import,gsc-api,load,normalize,organic,score,shards,tasks}.test.ts`, `netlify-cron.test.ts` | SEO-Modul im Admin |

### 3.2 E2E (Playwright, `tests/e2e/seo.spec.ts`)

Nur Requests, kein Browser-Rendering: Status, genau eine H1 im `<main>` vor dem Footer, Canonical, robots,
Anzahl hreflang, Filter vs. utm, 404, 308, Links auf Startseite und `/lieferung`, Preload-Anzahl,
Sitemap-Index und Teil-Sitemaps, robots.txt; gruppierte hreflang-Sätze für `/blumenversand-wien` und
`/en/send-flowers-vienna`. Läuft mit `npx playwright test` (siehe `docs/TESTING.md`).

### 3.3 Live-Werkzeuge

- `npm run geo:live` – lesender Live-Check für KI-Crawler und llms.txt (`scripts/geo-live-check.mjs`).
- Admin → SEO & KI → „KI & GEO“ – GEO-Report auf den Live-Daten.

## 4. Was noch nicht geprüft ist (nach dem Deploy nachholen)

1. Live mit curl: `https://bloomery.at/`, `/blumen/rosen`, `/en/blumen` → je **ein** 301 auf
   `https://blumora.at/<kanonischer Pfad>`; `https://blumora.at/blumen/` → 308 auf `/blumen`.
2. `/sitemap.xml` ist ein Sitemap-Index; `/sitemaps/en-landing.xml` enthält `/en/send-flowers-vienna`.
3. `/feeds/google-merchant.xml` antwortet 200, `application/xml`, `X-Robots-Tag: noindex`.
4. Die acht Content-Migrationen sind gelaufen (Server-Log „[blumora] content migration applied“, Datendokument
   `content-migrations`); Titles/H1 von `/`, `/en`, `/fr`, `/blumenversand-wien`, `/en/send-flowers-vienna`
   stichprobenartig prüfen.
5. Rich-Results-Test für eine Produkt-URL mit `?groesse=`; Search-Console-Berichte „Händlereinträge“,
   „Produkt-Snippets“, „Navigationspfade“.
6. `npm run geo:live` gegen die Live-Seite.

Bekannter Nebenbefund (nicht geändert): `g:max_handling_time` im Feed kommt aus `leadDays` (1); die NÖ-Zone wird
nur Di/Do/Sa beliefert, die echte längste Vorlaufzeit kann dort größer sein.

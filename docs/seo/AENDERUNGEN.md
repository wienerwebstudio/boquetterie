# Umgesetzte SEO-Änderungen (Stand 2026-12-05)

Branch `claude/seo-growth-engine`, **noch nicht deployt**. Diese Liste nennt jede Änderung im Repo mit Dateien,
Grund und erwarteter Wirkung. „Erwartete Wirkung“ ist eine begründete Erwartung, **keine Garantie** – gemessen
wird nach dem Deploy (siehe [WACHSTUMSPLAN-30-60-90.md](./WACHSTUMSPLAN-30-60-90.md)).

Die IDs (TSEO-, SD-, I-, SEO-PSEO-, ONP-, IL-, G-, OP-, SEO-ADM-) verweisen auf die Befunde in den
Analyse-Dokumenten dieses Ordners. Was **nicht** umgesetzt wurde, steht in [ROADMAP.md](./ROADMAP.md); was die
Inhaber selbst tun müssen, in [EXTERNE-MASSNAHMEN.md](./EXTERNE-MASSNAHMEN.md).

Inhaltsänderungen erreichen die Produktion (Postgres) nur über **Content-Migrationen** (Abschnitt 11). Jede
Migration ändert einen Wert nur, solange er noch dem alten Repo-Text entspricht – Änderungen aus dem Admin
werden nie überschrieben.

---

## 1. Technik (Sitemap, Rendering, Weiterleitungen)

### 1.1 Sitemap-Index, aufgeteilt nach Sprache und Seitentyp (TSEO-01, TSEO-06)
- **Was:** `/sitemap.xml` ist jetzt ein Sitemap-Index. Die Teil-Sitemaps liegen unter
  `/sitemaps/{sprache}-{core|products|landing}.xml` (mit hreflang und Bildern, ohne lastmod). Neu enthalten:
  die Themenseiten **aller** Live-Sprachen (vorher nur Deutsch). Seiten mit Platzhalter-Abschnitt, leere
  Kategorien, die abgeschaltete Abo-Seite, Hilfsseiten und Platzhalter-Rechtstexte bleiben draußen;
  Rechtstexte nur auf Deutsch. Beide Routen werden stündlich neu gebaut.
- **Dateien:** `src/lib/sitemap-entries.ts` (neu, rein), `src/lib/sitemap-data.ts` (neu, liest über `cms.ts`),
  `src/app/sitemap.xml/route.ts` (neu), `src/app/sitemaps/[file]/route.ts` (neu), `src/app/sitemap.ts` (gelöscht).
- **Warum:** Die 234 fremdsprachigen Themenseiten (z. B. `/en/send-flowers-vienna`) fehlten in der Sitemap.
  Getrennte Dateien machen die Indexierung je Sprache und Typ in Search Console ablesbar.
- **Erwartete Wirkung:** Die Seiten, die für die Suchanfragen jeder Sprache geschrieben sind, werden über die
  Sitemap gefunden. Die 540 „Gefunden – zurzeit nicht indexiert“ lassen sich nach Sprache/Typ zuordnen.

### 1.2 Listen- und Anlassseiten liefern den Inhalt im ersten HTML (TSEO-03)
- **Was:** Die vier `loading.tsx` entfernt. Breadcrumbs, H1, Intro, Kategorieleiste und (ohne Filter) das
  Produktraster stehen direkt im `<main>`. Gefilterte Varianten streamen weiter hinter dem Skeleton.
- **Dateien:** `blumen/(index)/loading.tsx`, `blumen/[category]/loading.tsx`, `anlaesse/(index)/loading.tsx`,
  `anlaesse/[slug]/loading.tsx` (gelöscht); `src/components/shop/shop-listing.tsx`.
- **Warum:** Der komplette Seiteninhalt samt H1 stand in einem versteckten Streaming-Block hinter dem Footer,
  im `<main>` nur ein Skeleton.
- **Erwartete Wirkung:** Crawler ohne JavaScript (KI-Suchbots, Googles erster HTML-Durchgang) sehen H1 und
  Produkte auf rund 575 Listen-URLs. FCP/LCP sollten sich verbessern.

### 1.3 Altdomain bloomery.at mit einem einzigen 301, Slash-Duplikate per 308 (TSEO-04, TSEO-09, OP-03, IL-8)
- **Was:** Ganz am Anfang von `proxy()` leitet `legacyHostRedirect()` (www.)bloomery.at mit **einem** 301 auf
  den kanonischen Pfad auf `https://blumora.at` (inkl. `/de/…`, deutscher Segmente unter anderer Sprache und
  Slash am Ende). `/api` bleibt auf dem alten Host erreichbar. `blumora.at/blumen/` → 308 auf `/blumen` (ohne
  Schleife; Unit-Test). Die Host-Weiterleitungen in `next.config.ts` bleiben als Rückfallebene.
- **Dateien:** `src/lib/legacy-host.ts` (neu), `src/proxy.ts`, `src/i18n/paths.ts` (`normalizeTrailingSlash`).
- **Warum:** Live liefen die Weiterleitungen über 2–3 Sprünge mit 308; 254 der 257 Backlinks kommen von
  bloomery.at. URLs mit Slash am Ende antworteten mit 200 (Duplikate).
- **Erwartete Wirkung:** Link-Signale der Altdomain kommen über einen sauberen 301 an – Voraussetzung für das
  Adressänderungs-Tool in Search Console. Keine Slash-Duplikate mehr.

### 1.4 JSON-LD mit den URLs der jeweiligen Sprache (TSEO-05, I-2)
- **Was:** Neue Funktion `localizedUrl()`. `productLd()` und `breadcrumbLd()` nehmen die Sprache entgegen; alle
  Aufrufer geben die Sprache der Anfrage weiter.
- **Dateien:** `src/lib/seo.tsx` und alle Aufrufer (Produkt, Themenseiten, Anlässe, Anfrage, Firmenkunden,
  Kontakt, Über uns, Geschenkfinder, Erinnerung, Blumen-Abo, Lieferung, FAQ, Geschenksets),
  `src/components/shop/shop-page.tsx`.
- **Warum:** Auf fremdsprachigen Seiten zeigten Breadcrumbs und `offers.url` auf deutsche URLs, auf
  Themenseiten sogar auf 404-URLs.
- **Erwartete Wirkung:** Strukturierte Daten und Canonical stimmen überein; keine Händlereintrags-Warnungen
  wegen abweichender URLs.

### 1.5 Tracking-Parameter setzen keine Seite mehr auf noindex (TSEO-08)
- **Was:** Nur echte Filter (`FILTER_KEYS`) und `sort` machen eine Listen-Variante `noindex`. `utm_*`, `gclid`,
  `fbclid`, `srsltid` und unbekannte Parameter nicht mehr; der Canonical zeigt weiter auf die Basis-URL.
- **Dateien:** `src/lib/shop-filters.ts` (`hasFilterParams`), `src/lib/metadata.ts`, `blumen/(index)/page.tsx`,
  `blumen/[category]/page.tsx`, `anlaesse/[slug]/page.tsx`.
- **Warum:** Live war z. B. `/blumen/rosen?utm_source=chatgpt.com` noindex – ChatGPT- und Instagram-Verkehr
  kommt über utm-Links.
- **Erwartete Wirkung:** Keine widersprüchlichen noindex-Signale bei geteilten oder getrackten Links.

### 1.6 Kein Vorladen von Produktbildern unter dem Hero (TSEO-12, teilweise)
- **Was:** Auf Themenseiten mit Hero-Bild lädt das Produktraster keine Bilder mehr vor (`priorityCount={0}`).
- **Dateien:** `src/app/[locale]/(shop)/[slug]/page.tsx`.
- **Warum:** Vier Produktbilder unterhalb des sichtbaren Bereichs konkurrierten mit dem LCP-Bild.
- **Erwartete Wirkung:** Besseres mobiles LCP auf den Themenseiten, die Einstiegsseiten für Ads und Suche sind.

### 1.7 SEO-Regressionstests (TSEO-18)
- **Was:** Unit-Tests für Sitemap, robots, Metadaten, JSON-LD je Sprache, Altdomain-/Slash-Helfer, `proxy()`
  selbst und die Startseiten-Links; Playwright-Spec `tests/e2e/seo.spec.ts` (Status, genau eine H1 im `<main>`,
  Canonical, robots, hreflang, Filter vs. utm, 404/308, Links, Preloads, Sitemap, robots.txt).
- **Dateien:** `tests/unit/{sitemap,robots,metadata,seo-jsonld,legacy-host,proxy-seo,home-topic-links}.test.ts`,
  `tests/e2e/seo.spec.ts`, `docs/TESTING.md`, `docs/I18N.md`.
- **Warum:** Es gab keine SEO-Regressionstests; jeder obige Befund wäre von einem Test erkannt worden.
- **Erwartete Wirkung:** Künftige i18n-, Inhalts- oder Layout-Änderungen können indexierbare Inhalte, hreflang
  oder Sitemap-URLs nicht unbemerkt entfernen. Ergebnisse: [TESTBERICHT.md](./TESTBERICHT.md).

---

## 2. Strukturierte Daten und Google Merchant Center

### 2.1 Produkt-Markup: Offer bzw. ProductGroup statt AggregateOffer (SD-01, SD-07)
- **Was:** Ein Produkt mit einer Größe → `Product` mit einem `Offer` (sku `${id}-${größe}`). Zwei oder mehr
  Größen → `ProductGroup` (`variesBy` size, `hasVariant` mit eigener sku, Größe, Bild und Offer-URL
  `?groesse=<id>`). Jedes Offer mit Preis, EUR, `NewCondition`, Verfügbarkeit, URL und Verkäufer-`@id`. Aktionen
  als durchgestrichener Preis (`StrikethroughPrice`) plus `priceValidUntil`. Anfrage-Produkte `MadeToOrder`
  statt `PreOrder`; Produkte mit Preis „auf Anfrage“ weiter ohne Offer.
- **Dateien:** `src/lib/seo.tsx`, `src/app/[locale]/(shop)/produkt/[slug]/page.tsx`.
- **Warum:** Händlereinträge akzeptieren nur `Offer`. Varianten brauchen eigene sku und eine vorwählende URL.
- **Erwartete Wirkung:** Produktseiten werden für Händlereinträge und kostenlose Produkteinträge geeignet;
  Aktionspreise erscheinen durchgestrichen.

### 2.2 Größe per URL vorwählen: `?groesse=` (SD-02)
- **Was:** `?groesse=<id>` wählt im Konfigurator (Radio, Preis) und in der Galerie (Bild) die Größe vor. Die
  eigene Wahl des Besuchers gewinnt immer; Preis-, Warenkorb- und Checkout-Logik unverändert; Canonical ohne
  Parameter.
- **Dateien:** `src/lib/product-variant.ts` (neu), `src/hooks/use-size-from-url.ts` (neu),
  `src/components/product/configurator.tsx`, `src/components/product/product-hero.tsx`.
- **Warum:** Variantenmarkup und Feed verlangen eine URL, die genau diese Größe mit Bild und Preis zeigt.
- **Erwartete Wirkung:** Keine Ablehnungen im Merchant Center wegen Preis-Abweichung.

### 2.3 Organisation und Website (SD-05, SD-06; nach Review angepasst, siehe 10.2/10.3)
- **Was:** `organizationLd` mit `@id` `/#organization`, Logo und `areaServed` (Stadt Wien plus je aktiver Zone
  außerhalb Wiens der Zonenname mit PLZ-Liste – nie ein ganzes Bundesland). Neues `websiteLd` (Name „Blumora“,
  `alternateName` blumora.at) nur auf der deutschen Startseite. Kein LocalBusiness, keine Bewertungen an der
  Organisation. **Keine** shopweite Rückgabe- und **keine** Versandangabe (offene Inhaber-Entscheidungen).
- **Dateien:** `src/lib/seo.tsx`, `src/app/[locale]/(shop)/page.tsx`.
- **Warum:** Logo, Website-Name und eindeutige Entität nach dem Domainwechsel bloomery.at → blumora.at.
- **Erwartete Wirkung:** Website-Name „Blumora“ in den Suchergebnissen, klarere Entität.

### 2.4 Rückgabe-Markup nur für Schnittblumen (nach Review, siehe 10.2)
- **Was:** `MerchantReturnNotPermitted` (AT) steht nur an Offers der Kategorien in `NO_RETURN_CATEGORIES`
  (rosen, bunt, pastell, elegant-weiss, saisonal, premium, blumenboxen, trauer). Pflanzen, Advent und
  Anfertigung auf Bestellung bekommen keine Rückgabeangabe.
- **Dateien:** `src/lib/seo.tsx`.
- **Warum:** AGB § 7 Abs. 4 und Widerrufsbelehrung sagen, dass das Widerrufsrecht bei Topfpflanzen und
  Geschenkartikeln „bestehen kann“. Das Markup darf den eigenen Rechtstexten nicht widersprechen.
- **Erwartete Wirkung:** Keine falsche „Keine Rückgabe“-Angabe bei Pflanzen.

### 2.5 Versandpreis für Feed (SD-04, Option A/B; nach Review angepasst, siehe 10.3)
- **Was:** `merchantShipping()` ermittelt **einen** AT-Preis: Maximum aus Zonengebühr plus günstigstem
  Zeitfenster-Aufschlag über die aktiven Zonen der Regionen aus `MERCHANT_FEED_SHIPPING_REGIONS`. **Leer =
  alle aktiven Zonen (heute 20,00 €).** „Wien“ (7,90 €) nur, wenn ausdrücklich gesetzt. Unbekannte Region →
  alle Zonen (nie zu niedrig). `maxHandlingDays` = größte Vorlaufzeit.
- **Dateien:** `src/lib/merchant-shipping.ts` (neu), `.env.example`, `docs/seo/MERCHANT-CENTER.md`.
- **Warum:** Merchant Center kennt für Österreich keinen PLZ- oder Regionsversand; zu niedrige Versandkosten
  verstoßen gegen die Richtlinien.
- **Erwartete Wirkung:** Feed bleibt richtlinienkonform; die Inhaber wählen per Env-Variable.

### 2.6 Google-Merchant-Produktfeed (SD-04)
- **Was:** RSS-2.0-Feed mit einem Eintrag je Größe (nur aktiv, lieferbar, nicht „auf Anfrage“, Preis > 0):
  id, item_group_id, Titel, Beschreibung, Link mit `?groesse`, Größenbild, weitere Bilder, Preis/Aktionspreis mit
  Zeitraum (Wiener Zeit inkl. Sommerzeit), Verfügbarkeit (Bestellpause/Lager → out_of_stock), Marke, Zustand,
  `identifier_exists no`, Größe, Google-Kategorie, Versand, custom_label_0. Stündlich neu, `noindex`. EN-Feed
  liefert 404, solange Englisch nicht live ist. Auf dem Repo-Inhalt: 174 Einträge (~250 KB).
- **Dateien:** `src/lib/merchant-feed.ts` (neu), `src/lib/merchant-feed-data.ts` (neu),
  `src/app/feeds/google-merchant.xml/route.ts` (neu), `src/app/feeds/google-merchant-en.xml/route.ts` (neu).
- **Warum:** Ohne Feed keine kostenlosen Produkteinträge und kein Shopping/PMax; die Ads-Kampagne läuft seit
  2026-12-03.
- **Erwartete Wirkung:** Produkteinträge mit Preisen, Aktionspreisen und Verfügbarkeit direkt aus der
  Datenbank, ohne Handpflege.

### 2.7 Sternebewertung nur aus echten Produktbewertungen (SD-08)
- **Was:** `aggregateRating` nur aus echten, verifizierten Produktbewertungen (Mittelwert, Anzahl) und sichtbar
  auf der Seite. Das statische Feld `product.rating` geht nicht mehr ins Markup.
- **Dateien:** `src/lib/review-rating.ts` (neu), `src/components/product/reviews.tsx`.
- **Warum:** Google verlangt, dass die Bewertung sichtbar ist; ein gepflegtes Zahlenfeld ist ein Richtlinienrisiko.
- **Erwartete Wirkung:** Sterne sind möglich, sobald echte Produktbewertungen da sind. Heute gibt es keine,
  daher wird keine Bewertung ausgegeben.

### 2.8 Breadcrumbs mit Startseite (SD-03, Rest)
- **Was:** BreadcrumbList beginnt auf Themen-, Über-uns-, Abo-, Geschenkset-, Shop- und Anlassseiten mit der
  Startseite.
- **Dateien:** `[slug]/page.tsx`, `ueber-uns/page.tsx`, `blumen-abo/page.tsx`, `geschenksets/page.tsx`,
  `anlaesse/(index)/page.tsx`, `anlaesse/[slug]/page.tsx`, `src/components/shop/shop-page.tsx`.
- **Warum:** Diese Seiten hatten einstufige Breadcrumbs ohne Wurzel.
- **Erwartete Wirkung:** Einheitliche Pfade in allen 25 Sprachen.

### 2.9 Produktseiten stündlich neu (nach Review, siehe 10.4)
- **Was:** `export const revalidate = 3600` auf der Produktseite.
- **Dateien:** `src/app/[locale]/(shop)/produkt/[slug]/page.tsx`.
- **Warum:** Die Seiten waren voll statisch; nach Aktionsende hätte das JSON-LD noch den alten Streichpreis und
  ein abgelaufenes `priceValidUntil` gezeigt.
- **Erwartete Wirkung:** Markup, sichtbare Seite und Feed bleiben innerhalb einer Stunde deckungsgleich.

---

## 3. Internationales SEO

### 3.1 hreflang zwischen gleichwertigen Themenseiten verschiedener Sprachen (I-1 Teil 3, TSEO-11)
- **Was:** Eine feste Tabelle im Code verknüpft Themenseiten gleicher Suchabsicht: Lieferung, aus dem Ausland,
  Florist, Same-Day, Rosen, Trauer, Valentinstag, Krankenhaus und Hotel (DE/EN). Metadaten und Sitemap nutzen
  dieselbe Funktion; aufgeführt wird nur, was existiert und indexierbar ist (immer reziprok). `x-default` = die
  deutsche Seite, wenn es eine gibt. Muttertag, Namenstage, Feiertage bewusst ohne Gruppe (Datum je Land anders).
- **Dateien:** `src/lib/landing-hreflang.ts` (neu), `src/app/[locale]/(shop)/[slug]/page.tsx`,
  `src/lib/sitemap-entries.ts`, `src/lib/metadata.ts`.
- **Warum:** Die 234 fremdsprachigen Themenseiten tragen das Kern-Keyword ihrer Sprache, hatten aber keine
  hreflang-Verknüpfung. Tabelle statt Inhaltsfeld → keine Datenbank-Migration.
- **Erwartete Wirkung:** Google zeigt eher die passende Sprachversion der Kernseiten – wichtigster Hebel für die
  43 % des Bestellwerts aus nicht-deutschen Shop-Versionen.
- **Hinweis:** Die Programmatic-Analyse (SEO-PSEO-06) hatte das wegen KW-01 offen gelassen; umgesetzt ist die
  Variante der International-Analyse. Inhaber können das bestätigen oder zurücknehmen (ROADMAP, Entscheidungen).

### 3.2 Startseiten-Titles mit Keyword vorn (I-3)
- **Was:** Neue Startseiten-Titles in 24 Sprachen (Keyword zuerst, „| Blumora“ am Ende), z. B. EN „Flower
  Delivery Vienna, Austria – Same Day & Sundays | Blumora“, FR jetzt mit „Autriche“, DE „Blumen bestellen &
  liefern in Wien – auch sonntags | Blumora“. Neue Descriptions (≤ 160 Zeichen) für de, en, fr, tr, bks, ru,
  uk, ro, pl, da, fi; Express immer mit „je nach Verfügbarkeit“. Tschetschenisch unverändert. PWA-Manifest-Name
  = Markenname.
- **Dateien:** `src/lib/content-updates-home-seo.ts` (neu), `src/lib/content-migrations.ts`,
  `content/settings.json`, `content/i18n-*.json` (23 Dateien), `src/app/manifest.ts`.
- **Warum:** Alle Titles begannen mit der noch unbekannten Marke; der französische Title konnte Vienne in
  Frankreich meinen.
- **Erwartete Wirkung:** Bessere Relevanz und Klickrate für das Hauptkeyword jeder Sprache, vor allem im
  englischen Cluster auf Position 24–35.

### 3.3 Lieferseiten EN/TR ohne Startseiten-Keyword (I-4, teilweise)
- **Was:** Neue Titles „Send Flowers to Vienna, Austria – How It Works“ und „Viyana'ya çiçek gönder – teslimat
  nasıl işler“.
- **Dateien:** `src/lib/content-updates-home-seo.ts`, `src/lib/content-migrations.ts`,
  `content/landing-pages-en.json`, `content/landing-pages-tr.json`.
- **Warum:** Startseite und Lieferseite zielten auf dasselbe Keyword.
- **Erwartete Wirkung:** Eine klare Ziel-URL je Suchabsicht in EN und TR.

### 3.4 Keine doppelte Marke im Title (I-5)
- **Was:** `pageMetadata` entfernt ein „| Blumora“ bzw. „– Blumora“ am Ende, bevor das Layout die Marke anhängt
  (auch im Open-Graph-Title).
- **Dateien:** `src/lib/metadata.ts` (`withoutTrailingBrand`).
- **Warum:** 15 Themenseiten (it, fi, sq, cs) zeigten „… | Blumora | Blumora“.
- **Erwartete Wirkung:** Sauberere Snippets mit mehr Platz für Keywords – auch für künftige Admin-Eingaben.

### 3.5 Crawlbare Sprachlinks im Footer (I-7)
- **Was:** Der Footer listet jede Live-Sprache als echten Link auf deren Startseite (mit `lang`/`hrefLang`/`dir`),
  immer im Server-HTML.
- **Dateien:** `src/components/layout/language-switcher.tsx` (`FooterLanguageLinks`),
  `src/components/layout/footer.tsx`.
- **Warum:** Der Sprachumschalter renderte seine Links erst nach einem Klick.
- **Erwartete Wirkung:** Crawler finden jede Sprachversion zusätzlich zu hreflang.

### 3.6 Sprachen in llms.txt (I-8)
- **Was:** Neuer Abschnitt „Sprachen“ in `/llms.txt` mit den Startseiten aller Live-Sprachen und den
  englischen Einstiegsseiten.
- **Dateien:** `src/lib/llms.ts`, `src/lib/llms-data.ts`.
- **Warum:** llms.txt hatte keine einzige nicht-deutsche URL, während Umami Verkehr von chatgpt.com zeigt.
- **Erwartete Wirkung:** KI-Assistenten können auf die passende Sprachversion verweisen.

### 3.7 Rechtstexte in Fremdsprachen mit eigenem Canonical (I-10)
- **Was:** Weiter `noindex, follow`, aber Canonical auf sich selbst statt auf die deutsche URL.
- **Dateien:** `src/components/content/cms-page.tsx`.
- **Warum:** Google rät von noindex plus Canonical auf eine andere URL ab.
- **Erwartete Wirkung:** Widerspruchsfreie Signale.

---

## 4. Themenseiten-Qualität (Indexierbarkeit, Programmatic SEO)

### 4.1 Zentrale Qualitätsprüfung (SEO-PSEO-01, -02, -13)
- **Was:** Ein reines Gate prüft Themen-, Kategorie- und Anlassseiten. **Hart** (→ noindex,follow und raus aus
  der Sitemap): weniger als 4 bestellbare Produkte, Platzhalter `[…]`, Sprache nicht live, Pflichttext leer,
  nicht-deutsche Seite mit > 3 % rein deutschen Wörtern, Duplikat. **Weich** (Test mit Ratchet-Baseline):
  weniger als 6 Produkte, weniger als 250 eigene Wörter, starke Produktüberschneidung, Filter identisch mit
  einer Kategorie. Gleiches Urteil an vier Stellen: Metadaten der Themenseiten, Kategorien, Anlässe, Sitemap;
  die Startseiten-Links nehmen nur Seiten, die das Gate bestehen.
- **Dateien:** `src/lib/seo/indexability.ts` (neu), `src/lib/seo/indexability-server.ts` (neu),
  `[slug]/page.tsx`, `blumen/[category]/page.tsx`, `anlaesse/[slug]/page.tsx`, `src/lib/sitemap-entries.ts`,
  `src/app/[locale]/(shop)/page.tsx`, [INDEXIERBARKEIT.md](./INDEXIERBARKEIT.md).
- **Warum:** Es gab keine gemeinsame Qualitätsprüfung; Anlass- und Themenseiten waren immer index,follow.
- **Erwartete Wirkung:** Heute fällt keine Themenseite durch. Kategorien `saisonal`, `blumenboxen` und Anlässe
  `geburt`, `hochzeit` werden noindex,follow und verlassen die Sitemap in allen 25 Sprachen (bis zu 100 dünne
  URLs). Sie kommen automatisch zurück, sobald sie mindestens 4 bestellbare Produkte haben.

### 4.2 Produktauswahl je Suchabsicht (SEO-PSEO-03, -07)
- **Was:** Eine Auswahlfunktion `landingProducts()` für Seite, Gate und Tests; neue optionale Filterfelder
  `pin`, `sort`, `diversify`, `maxPrice` (auch im Admin-Editor für Themenseiten).
- **Dateien:** `src/lib/landing-products.ts` (neu), `src/types/index.ts`, `src/components/admin/schemas.ts`.
- **Warum:** Seiten mit unterschiedlicher Absicht zeigten exakt dieselben 8 Rosensträuße.
- **Erwartete Wirkung:** Produktraster passend zur Absicht, bessere Treffer für Besucher.

### 4.3 Neue Filter in allen Sprachen (Migration `2026-12-05-seo-landing-filters`)
- **Was:** Lieferhubs und Same-Day mischen Kategorien (Same-Day günstigste zuerst), 21 „aus dem Ausland“-Seiten,
  DE-Wochenende und EN-Hotel gemischt; Hochzeitsseiten in 14 Sprachen und Geburtsseiten (bks, fr) mit dem
  Filter, den die gut gefüllten Sprachversionen schon nutzten; „Blumen zu Weihnachten“ zeigt die Weihnachts- und
  Adventkränze zuerst.
- **Dateien:** `src/lib/landing-filter-updates.ts` (neu), `src/lib/content-migrations.ts`,
  `content/landing-pages*.json` (25 Dateien), `src/lib/landing-pages-wave1.ts`.
- **Warum:** SEO-PSEO-03/04/07; Produktion läuft auf Postgres, daher Migration.
- **Erwartete Wirkung:** Die 16 dünnen Hochzeits-/Geburtsseiten sind repariert statt noindex; Hub, Same-Day,
  Ausland und Hotel unterscheiden sich in jeder Sprache; die Weihnachtsseite zeigt in der Saison Kränze.

### 4.4 Drei neue Themenseiten (SEO-PSEO-08, KW-08, KW-11; Migration `2026-12-05-seo-landing-wave2`)
- **Was:** `/blumen-ins-krankenhaus-liefern-wien`, `/en/hospital-flower-delivery-vienna`,
  `/blumen-ins-hotel-liefern-wien` (Hotels und Restaurants). Nur belegte Fakten (23 Bezirke, Mo–So,
  1-Stunden-Fenster 9–22 Uhr, Bestellschluss, Express 1–2 h je nach Verfügbarkeit laut FAQ, Übergabe an der
  Rezeption laut FAQ, 25 Sprachen, WhatsApp). Keine Krankenhaus-Regeln behauptet („bitte auf der Station
  nachfragen“). 339–375 Wörter, 8 Produkte, alle Gate-Kriterien bestanden.
- **Dateien:** `src/lib/landing-pages-wave2.ts` (neu), `content/landing-pages.json`,
  `content/landing-pages-en.json`, `src/lib/content-migrations.ts`, `src/lib/landing-links.ts`.
- **Warum:** Krankenhäuser, Hotels und Restaurants sind Inhaber-Stärken mit eigener Suchabsicht.
- **Erwartete Wirkung:** Eigene Einstiegsseiten für diese Lieferungen ohne Doorway-Risiko. Bewusst nicht gebaut:
  Bezirks-, Farb-, Größen-, Budgetseiten, eigene EN-Seiten für Express/Sonntag/Abend.

### 4.5 Tests und Doku
- **Dateien:** `tests/unit/indexability.test.ts`, `tests/unit/fixtures/seo-soft-baseline.json` (Ratchet),
  `tests/unit/sitemap.test.ts`, `tests/unit/landing-pages.test.ts`, [INDEXIERBARKEIT.md](./INDEXIERBARKEIT.md).
- **Erwartete Wirkung:** Neue dünne, doppelte oder unübersetzte Seiten lassen CI scheitern; die weiche
  Altlast kann nur sinken.

---

## 5. On-Page (Migration `2026-12-05-seo-onpage`)

### 5.1 Express und Sonntag auf den DE/EN-Themenseiten (ONP-01, -07, -08, KW-06, KW-07)
- **Was:** Neue Abschnitte auf `/blumen-heute-liefern-wien` („Express in 1–2 Stunden“),
  `/blumen-am-wochenende-liefern` („Express auch am Sonntag“, Links zu Muttertag/Vatertag/Valentinstag),
  `/blumenversand-wien` („Heute, express oder am Sonntag“, „An Firmen, Hotels und Krankenhäuser“). EN:
  Same-Day-Seite mit Express und „Sunday flower delivery in Vienna“; „from abroad“ mit Express/Sonntag und
  „Sprache + WhatsApp“, nicht mehr auf UK/USA verengt; send-flowers-vienna mit Express-Absatz. FAQ `f-express`
  (und `f-today`) ergänzt. Express immer mit „je nach Verfügbarkeit“ und Bestellschluss.
- **Dateien:** `src/lib/content-updates-onpage.ts` (neu), `src/lib/content-migrations.ts`,
  `content/landing-pages.json`, `content/landing-pages-en.json`, `src/lib/landing-pages-wave1.ts`.
- **Warum:** Express und Sonntag sind die stärksten Inhaber-Fakten, standen aber auf keiner DE/EN-Themenseite.
- **Erwartete Wirkung:** Mehr Relevanz für „heute“, „express“, „same day“, „Sonntag“; bessere Conversion bei
  dringenden Bestellungen und Bestellern im Ausland.

### 5.2 Eine Rolle pro URL (ONP-03, KW-09)
- **Was:** Startseiten-H1 „Blumen liefern lassen in ganz Wien“; `/blumenversand-wien` Title „Blumenversand
  Wien: Ablauf, Kosten, Lieferzeit“; `/lieferung` Title „Lieferkosten & Lieferzeiten in Wien“; `/en/delivery`
  „Delivery Areas, Fees & Times in Vienna“ – jeweils mit passender H1 und Description.
- **Dateien:** `src/lib/content-updates-onpage.ts`, `content/homepage.json`, `content/pages.json`,
  `content/i18n-en.json`, `content/landing-pages.json`.
- **Warum:** „Blumen liefern lassen in Wien“ stand gleichzeitig in drei Titles; Startseite und
  `/blumenversand-wien` hatten jeweils das Keyword der anderen in der H1.
- **Erwartete Wirkung:** Rankings für „blumenversand wien“ und „blumen bestellen wien“ verteilen sich nicht mehr
  auf mehrere URLs.

### 5.3 Gekürzte Titles (ONP-06)
- **Was:** Abgeschnittene Titles auf ≤ 60 Zeichen inkl. „ | Blumora“: `/blumen-zum-geburtstag`,
  `/rosen-liefern`, Anlass Geburtstag, `/en/flowers`, EN send-flowers-vienna, EN Krankenhaus-Seite.
- **Dateien:** `content/landing-pages.json`, `content/occasions.json`, `content/i18n-en.json`,
  `content/landing-pages-en.json`, `src/lib/content-updates-home-seo.ts`, `src/lib/landing-pages-wave2.ts`.
- **Warum:** 61–80 Zeichen lange Titles wurden in den Suchergebnissen abgeschnitten.
- **Erwartete Wirkung:** Vollständige Titles mit Keyword vorn, höhere Klickrate.

### 5.4 Vertrauen und WhatsApp auf allen Themenseiten (ONP-05)
- **Was:** Vorhandene TrustBar unter dem Hero und eine WhatsApp-Zeile im FAQ-Block, alle Sprachen, ohne neue
  Texte und ohne Bewertungen.
- **Dateien:** `src/app/[locale]/(shop)/[slug]/page.tsx`.
- **Warum:** Organische Einstiegsseiten hatten keine Vertrauens- und Kontaktelemente.
- **Erwartete Wirkung:** Höhere Conversion, vor allem bei Bestellern außerhalb Österreichs.

### 5.5 „Lieferung in ganz Wien“ wieder im Hero (ONP-09)
- **Was:** Der Hero-Fakt hängt jetzt an `coversAllOfVienna(zones)` (jede PLZ 1010–1230 hat eine aktive Zone).
- **Dateien:** `src/lib/delivery.ts`, `src/app/[locale]/(shop)/page.tsx`, `src/components/home/hero.tsx`.
- **Warum:** Die aktive NÖ-Zone blendete das Kernversprechen auf der Live-Startseite aus.
- **Erwartete Wirkung:** „23 Bezirke / ganz Wien“ ist im Hero wieder sichtbar.

### 5.6 FAQ-Markup auf Anlassseiten (ONP-14)
- **Was:** FAQPage-JSON-LD für die sichtbaren FAQs; `f-card` („Grußkarten kommen bald“) durch `f-today` ersetzt.
- **Dateien:** `src/app/[locale]/(shop)/anlaesse/[slug]/page.tsx`.
- **Warum/Wirkung:** Konsistente Daten und eine nützlichere Same-Day-Antwort. (Google zeigt FAQ-Rich-Results seit
  2026-05-07 nicht mehr; Nutzen liegt bei Inhalt und KI-Lesbarkeit, nicht im Snippet.)

### 5.7 Tests
- `tests/unit/seo-onpage.test.ts` (Migration, Idempotenz, Admin-Edits bleiben, Express nur mit Bedingung, Links
  existieren, DE/EN-Title ≤ 60 und Description ≤ 160 Zeichen, `coversAllOfVienna`).

---

## 6. Interne Verlinkung

### 6.1 Themen-Tabelle (IL-1, IL-3, IL-5, IL-10)
- **Was:** `LANDING_TOPICS` sagt je Sprache, welche Themenseite welches Thema bedient (übernimmt die
  Sprachgruppen aus 3.1, ergänzt deutsche und saisonale Themen mit Saisonfenstern und zugehörigen Kategorien/
  Anlässen).
- **Dateien:** `src/lib/landing-topics.ts` (neu).
- **Warum:** Alle Link-Module brauchen Thema und Art jeder Seite; Tabelle im Code, kein Migrationsbedarf.
- **Erwartete Wirkung:** Eine Quelle für alle Module; neue Seiten brauchen nur einen Eintrag.

### 6.2 Link-Funktionen (IL-1, IL-3, IL-4, IL-6, IL-7)
- **Was:** Reine Funktionen, die nur existierende, indexierbare Seiten liefern: Startseiten-Themen (Kernseiten
  plus ein Saison-Platz nach Wiener Datum), `/lieferung`, Anlass- und Kategorieseiten (max. 4 passende
  Themenseiten), Gegenstück-Listings, Breadcrumb-Eltern, Produktseite (Anlässe, Lieferoptionen, andere Farben),
  gleichmäßigere Empfehlungen („Das könnte auch gefallen“).
- **Dateien:** `src/lib/internal-links.ts` (neu), `src/lib/landing-links.ts` (Sprachgruppen, `pageKind()`).
- **Warum:** Alle 275 Themenseiten waren verwaist (nur untereinander verlinkt); 3–4 Produkte bekamen keine
  Empfehlung.
- **Erwartete Wirkung:** Laut Test ist jede Themenseite jeder Sprache höchstens 3 Klicks von ihrer Startseite
  entfernt, Hub und Same-Day-Seite 1 Klick; jedes bestellbare Produkt bekommt mindestens eine Empfehlung.

### 6.3 Link-Module in den Seiten
- **Was:** Gemeinsame `LinkList`; Startseite und `/lieferung` (Kernseiten), Anlass- und Kategorieseiten
  („Weitere Anlässe & Themen“), Themenseiten mit sichtbarem Breadcrumb-Elternteil, Produktseite mit „In anderen
  Farben“, „Passt zu diesen Anlässen“ und „Passende Lieferoptionen“. Keine Footer-Linkliste (bewusst).
- **Dateien:** `src/components/links/link-list.tsx`, `src/components/links/related-topics.tsx`,
  `src/components/home/topic-links.tsx`, `src/components/product/context-links.tsx`,
  `src/components/product/color-siblings.tsx`, `src/components/product/related.tsx`, die Seiten
  `page.tsx` (Startseite), `lieferung`, `anlaesse/[slug]`, `[slug]`, `produkt/[slug]`,
  `src/components/shop/shop-page.tsx`, `src/i18n/messages/*/product.ts` (3 neue Keys in 25 Sprachen).
- **Warum:** Kontextlinks auf Themenseiten fehlten auf allen Shop-Seiten.
- **Erwartete Wirkung:** Linkkraft fließt zu Hub-, Same-Day-, Trauer-, Krankenhaus- und Wochenendseiten;
  Käufer sehen passende Lieferoptionen und Farbvarianten.

### 6.4 Tests
- `tests/unit/internal-links.test.ts` (20 Tests inkl. Klicktiefe ≤ 3), `tests/unit/home-topic-links.test.ts`.

---

## 7. GEO (Sichtbarkeit in KI-Suchen)

Erster Durchgang (siehe [GEO.md](./GEO.md) §13):
- **G-0/G-11 robots:** Auswertung nach RFC 9309 plus Test für alle KI-/Such-Crawler; Disallow auch für
  lokalisierte Warenkorb-/Checkout-/Konto-Pfade. Dateien `src/lib/geo/robots-eval.ts`, `src/lib/robots-rules.ts`,
  `src/app/robots.ts`.
- **G-2 Zahlarten in der FAQ:** `f-payment` in 25 Sprachen mit Platzhalter `{zahlungsarten}` aus dem Checkout
  (Migration `2026-12-05-geo-faq-payment-methods`). Dateien `src/lib/faq-tokens.ts`, `src/lib/cms-localized.ts`,
  `src/lib/content-updates-geo.ts`. Warum: FAQ nannte keine, Themenseiten falsche Zahlarten.
- **G-3 llms.txt:** Datenstand, 23 Bezirke + NÖ-Zone, Express aus FAQ, Liefersperren, Zahlarten, EN-FAQ.
- **G-6 FAQ `f-abroad`:** „Kann ich aus dem Ausland Blumen nach Wien schicken?“ in DE + 23 Sprachen
  (Migration `2026-12-05-geo-faq-abroad`).
- **G-8:** Kanal `claude` in Attribution und Analytics (`src/lib/attribution.ts`).
- **G-9 GEO-Report:** Prüf-Bibliothek `src/lib/geo/*`, Admin-Tab „KI & GEO“, Live-Check `npm run geo:live`
  (`scripts/geo-live-check.mjs`).

Zweiter Durchgang:
- **G-4 AboutPage/ContactPage:** `/ueber-uns` und `/kontakt` tragen in allen Sprachen dieselbe Organisations-
  Entität (`entityPageLd()` in `src/lib/seo.tsx`). Wirkung: Wer nur diese Seiten lädt, findet Kontakt und Sprachen.
- **G-7 Liefersperren sichtbar:** `upcomingBlackoutDates()` in `src/lib/delivery.ts`; `/lieferung` nennt in allen
  25 Sprachen die kommenden Tage ohne Lieferung (Key `content.delivery.noDeliveryOn`), llms.txt nutzt dieselbe
  Funktion. Wirkung: Fragen wie „liefert ihr am 25.12.?“ sind aus Live-Daten beantwortbar.
- **G-10 IndexNow (env-aktiviert, `INDEXNOW_KEY`):** Nach dem Speichern von Produkten, deutschen Themenseiten,
  FAQ und Liefergebieten werden die öffentlichen URLs aller Sprachen an IndexNow gemeldet; Schlüsseldatei
  `/indexnow-key.txt` (ohne Variable 404). Dateien `src/lib/indexnow.ts`, `src/app/indexnow-key.txt/route.ts`,
  `src/app/admin/actions.ts`, [INDEXNOW.md](./INDEXNOW.md). Wirkung (Hypothese): schnellere Aufnahme bei Bing,
  das Copilot und die ChatGPT-Suche nutzen.

---

## 8. Off-Page, Outreach, Presse

Erster Durchgang (siehe [OFFPAGE.md](./OFFPAGE.md)):
- **OP-01 Outreach rechtssicher:** Pflichtfeld „Rechtsgrundlage“ je Kontakt und Versandsperre ohne gültige
  Grundlage (`src/lib/outreach/legal.ts`, `src/lib/outreach/validate.ts`, Admin-Formulare). Grund: § 174 TKG 2021.
- **OP-03:** siehe 1.3.
- **OP-05 Bewertungs-Links:** Einstellung `reviewLinks`, Anzeige nach eigener Bewertung und in der Bewertungs-Mail
  für alle Kunden, ohne Vorauswahl (`src/lib/review-links.ts`).
- **OP-08 Presseseite:** `/presse` bzw. `/en/press` (Migration `2026-12-05-seo-press-page`,
  `src/lib/press-page.ts`, `src/app/[locale]/(shop)/presse/`). Ohne Hinweis auf bloomery.at (siehe 10.1).

Zweiter Durchgang:
- **OP-11 Startvorlagen:** 9 Entwürfe (Ratgeber, Presse DE/EN, Community, Expat EN, Hotel-Concierge EN, Hochzeit
  DE/EN, Event) in `src/lib/outreach/starter-templates.ts`; Fakten, die die Inhaber liefern oder freigeben
  müssen, bleiben `[…]` und blockieren den Versand. Button „fehlende Startvorlagen ergänzen“ (überschreibt
  nichts): `src/app/admin/outreach/actions.ts`, `src/components/admin/outreach/add-starters-button.tsx`,
  `src/app/admin/outreach/vorlagen/page.tsx`.
- **llms.txt** verlinkt die Presseseite, sobald sie existiert (`src/lib/llms.ts`).
- **OP-15 Partner-Badge:** `public/images/brand/partner-badge.svg` mit Snippet (nur Markenanker, `rel=nofollow`
  empfohlen), Regeln in `docs/PARTNER-PORTAL.md`.

---

## 9. SEO-Modul im Admin („SEO & KI“, `/admin/seo`)

- **Was:** CSV-Import der Search-Console-Exporte (DE/EN-Kopfzeilen, max. 5 MB), env-aktivierte Search-Console-API
  (Service-Account, nur Lese-Scope, täglicher Sync mit Backfill, Sitemap-Status, optionale URL-Prüfung),
  Chancen-Score mit CTR-Kurve, Aufgabenliste mit Status und Vorher/Nachher-Baseline, organischer Umsatz und
  Rohertrag je Einstiegsseite (auch andere Suchmaschinen), Indexierungs-Übersicht, Land × Sprache,
  Kannibalisierung (im API-Modus mit Spalte „Tageswechsel“), GEO-Report. Navigationspunkt „SEO & KI“.
- **Dateien:** `src/lib/seo/*` (u. a. `score.ts`, `analysis.ts`, `tasks.ts`, `organic.ts`, `sync.ts`,
  `gsc-api.ts`, `csv-import.ts`), `src/app/admin/seo/{page.tsx,actions.ts,import/route.ts}`,
  `src/components/admin/seo/{tabs,geo-report}.tsx`, `src/app/api/cron/seo-sync/route.ts`,
  `netlify/functions/cron-seo-sync.mts`, `src/lib/cms.ts` (seo-Zugriffe), `src/components/admin/admin-shell.tsx`,
  `docs/SEO-DASHBOARD.md`, `.env.example` (`GSC_*`).
- **Warum:** Es gab kein Werkzeug, das Suchdaten mit Bestellungen verknüpft und daraus Prioritäten ableitet.
- **Erwartete Wirkung:** Die Inhaber sehen, wo profitable organische Bestellungen am schnellsten wachsen können,
  und arbeiten eine priorisierte Liste ab. Das Modul ändert selbst nichts an der Live-Seite.
  Ablauf: [WACHSTUMSKREISLAUF.md](./WACHSTUMSKREISLAUF.md).

---

## 10. Korrekturen nach dem Code-Review

### 10.1 Presseseite nennt bloomery.at nicht mehr
- **Dateien:** `content/pages.json` (presse), `content/i18n-en.json` (pages.presse),
  `tests/unit/press-page.test.ts` (prüft jetzt, dass „bloomery“ **nicht** vorkommt), `docs/seo/GEO.md`,
  `docs/seo/OFFPAGE.md`.
- **Warum:** „BLOOMERY“ ist eine eingetragene EU-Wortmarke eines Dritten; Nennung erst nach anwaltlicher Prüfung
  (O-7). `/presse` ist live noch 404, daher reicht der geänderte Repo-Text.

### 10.2 Keine shopweite „Keine Rückgabe“-Angabe
- Siehe 2.4. Test in `tests/unit/seo.test.ts`, Doku `docs/seo/MERCHANT-CENTER.md` §4.3.

### 10.3 Kein zu niedriger Versandpreis, kein „ganz Niederösterreich“
- `hasShippingService` aus dem JSON-LD entfernt (Österreich lässt sich nur als Ganzes auszeichnen, beliefert wird
  nur Wien plus 9 PLZ-Bereiche in NÖ). `areaServed` nennt nur Wien plus Zonenname mit PLZ-Liste. Feed-Standard
  jetzt alle aktiven Zonen (20,00 €), siehe 2.5. Tests in `tests/unit/merchant-feed.test.ts` und
  `tests/unit/seo.test.ts`; Doku `.env.example`, `MERCHANT-CENTER.md`, `STRUCTURED-DATA-MERCHANT.md`, `GEO.md`.

### 10.4 Produktseiten veralten nicht mehr
- Siehe 2.9.

---

## 11. Content-Migrationen (laufen beim ersten Start nach dem Deploy)

| ID | Inhalt |
|---|---|
| `2026-12-05-geo-faq-payment-methods` | FAQ `f-payment` mit Zahlarten-Platzhalter, 25 Sprachen |
| `2026-12-05-geo-faq-abroad` | neue FAQ `f-abroad`, DE + 23 Sprachen |
| `2026-12-05-seo-press-page` | Presseseite `/presse`, `/en/press` |
| `2026-12-05-seo-home-titles` | Startseiten-Titles 24 Sprachen, Descriptions 11 Sprachen |
| `2026-12-05-seo-delivery-page-titles` | Lieferseiten-Titles EN, TR |
| `2026-12-05-seo-landing-filters` | Produktfilter der Themenseiten, alle Sprachen |
| `2026-12-05-seo-landing-wave2` | 3 neue Themenseiten (Krankenhaus DE/EN, Hotel DE) |
| `2026-12-05-seo-onpage` | Express/Sonntag-Abschnitte, Rollen je URL, gekürzte Titles, FAQ-IDs |

Alle ändern nur Werte, die noch dem alten Repo-Text entsprechen; ein zweiter Lauf ändert nichts.

## 12. Neue Umgebungsvariablen

| Variable | Pflicht | Wirkung |
|---|---|---|
| `MERCHANT_FEED_SHIPPING_REGIONS` | nein | Regionen für den Feed-Versandpreis. Leer = alle aktiven Zonen (20,00 €); `Wien` = 7,90 € (Option A, nur mit Standort-Targeting) |
| `INDEXNOW_KEY` | nein | aktiviert IndexNow; leer = nichts wird gesendet, `/indexnow-key.txt` = 404 |
| `GSC_SERVICE_ACCOUNT_JSON` (Secret), `GSC_SITE_URL` | für API-Modus | Search-Console-Sync im SEO-Modul; ohne = CSV-Import |
| `GSC_SYNC_DAYS`, `GSC_URL_INSPECTION_DAILY` | nein | Sync-Fenster (Standard 5), URL-Prüfungen pro Tag (Standard 0) |

Der Cron `cron-seo-sync` braucht wie die anderen Crons `CRON_SECRET`.

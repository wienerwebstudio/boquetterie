# Internationales SEO – Blumora (Stand 2026-12-05)

Analyse aller 25 Shop-Sprachen: Technik (hreflang, Canonical, URLs, Sitemap, strukturierte Daten),
Übersetzungsqualität der SEO-Texte und Keyword-Ziele pro Sprache mit konkreten Title-/Description-
Vorschlägen. Ergänzt [KEYWORD-MAPPING.md](./KEYWORD-MAPPING.md) (dort: DE/EN-Cluster im Detail,
Kannibalisierungs-Paare) und [WETTBEWERB.md](./WETTBEWERB.md). Wo sich die Dokumente überschneiden,
gilt KEYWORD-MAPPING für die Zuordnung Keyword → URL, dieses Dokument für Technik und Snippets.

## Spielregeln

- **Keine erfundenen Suchvolumen.** Es gibt keine Volumendaten. Jede Keyword-Zeile hat eine Datenbasis:
  - **Search Console (Owner)** – Durchschnittsposition laut Inhaber (Stand 2026-12-03).
  - **SERP-Sichtung** – eigene Websuche am 2026-12-04/05. Achtung: Die verfügbare Websuche ist
    US-basiert, nicht google.at/google.ro usw. Sie zeigt, *welche Art von Seiten* zu einer Anfrage
    gefunden wird, nicht die echte Reihenfolge in Österreich/im Herkunftsland und **kein Volumen**.
  - **Hypothese** – plausible Formulierung von Muttersprachler:innen, nicht geprüft. Vor größerem
    Aufwand mit Search Console (Leistung → Suchanfragen, Filter „Seite enthält /tr/“ usw.), dem
    Suchbegriff-Bericht der Google-Ads-Kampagne (seit 2026-12-03) oder dem Keyword-Planer prüfen.
- Fakten in Snippets nur aus dem Repository bzw. vom Inhaber: alle 23 Bezirke; Same Day bis 18:30
  (sonntags bis 17:45); Express in 1–2 Stunden **je nach Verfügbarkeit** (Settings: „ohne Aufpreis“);
  Sonntagslieferung; stündliche Zeitfenster 09:00–22:00; Liefergebühr 0 / 4,90 / 7,90 € je Bezirk;
  Partner-Floristen in Wien; WhatsApp-Kundenservice; Lieferungen an Hotels, Restaurants, Krankenhäuser;
  Bestellung aus dem Ausland; 25 Sprachen. Nichts darüber hinaus.
- Fremdsprachige Snippet-Vorschläge sind von einer nicht-muttersprachlichen KI formuliert →
  **vor Livegang von Muttersprachler:innen gegenlesen lassen** (besonders TR, BKS, CE, FA, AR).
- Title-Länge: Ziel ≤ 60 Zeichen *inklusive* „ | Blumora“ (das Layout hängt die Marke automatisch an,
  `src/app/[locale]/layout.tsx`, `template: "%s | Blumora"`). Description: 120–158 Zeichen.

---

## 0. Umsetzungsstand (2026-12-05, Branch `claude/seo-growth-engine`, noch nicht deployt)

| Befund | Stand | Wo |
|---|---|---|
| I-1 Sitemap | umgesetzt (SEO-Technik): alle Themenseiten aller Sprachen in `/sitemaps/{sprache}-landing.xml` | `src/lib/sitemap-entries.ts` |
| I-1 interne Links | umgesetzt (SEO-Technik): Startseite und `/lieferung` jeder Sprache verlinken die Kernseiten | `src/lib/landing-links.ts` |
| I-1 hreflang-Gruppen | umgesetzt: **feste Tabelle im Code** statt Feld `group` + Migration – die Zuordnung ist eine SEO-Entscheidung, fehlende/umbenannte/noindex-Seiten fallen zur Laufzeit heraus, keine Datenbank-Änderung nötig. Gruppen: delivery, from-abroad, florist, same-day, roses, funeral, valentines, hospital (DE/EN), hotel (DE/EN). Muttertag u. ä. bewusst nicht (Datum je Land verschieden). `x-default` = DE, wenn eine DE-Seite Mitglied ist, sonst keins. | `src/lib/landing-hreflang.ts`, `[slug]/page.tsx`, Sitemap |
| I-2 JSON-LD | umgesetzt (SEO-Technik) | `src/lib/seo.tsx` |
| I-3 Startseiten-Titles | umgesetzt für 24 Sprachen (ce unverändert), Descriptions de/en/fr/tr/bks/ru/uk/ro/pl/da/fi neu (≤ 160 Zeichen, Express „je nach Verfügbarkeit“); Migration `2026-12-05-seo-home-titles` | `src/lib/content-updates-home-seo.ts` |
| I-4 Kannibalisierung | teilweise: Lieferseiten-Title EN („Send Flowers to Vienna, Austria – How It Works“, von On-Page auf ≤ 60 Zeichen gekürzt) und TR („Viyana'ya çiçek gönder – teslimat nasıl işler“); Migration `2026-12-05-seo-delivery-page-titles`. Übrige Sprachen erst nach Search-Console-Daten (Seite × Suchanfrage). | dito |
| I-5 doppelte Marke | umgesetzt im Code (`withoutTrailingBrand`), keine Inhaltsänderung nötig | `src/lib/metadata.ts` |
| I-6 x-default EN | **nicht umgesetzt** – Inhaber-Entscheidung offen | – |
| I-7 Sprachlinks | umgesetzt: Sprachliste im Footer (Links auf die Sprach-Startseiten, `lang`/`hrefLang`) | `language-switcher.tsx` (`FooterLanguageLinks`) |
| I-8 llms.txt | umgesetzt: Abschnitt „Sprachen“ (Startseiten aller Sprachen + EN-Einstiegsseiten) | `src/lib/llms.ts` |
| I-10 Rechtstexte | umgesetzt: Fremdsprachen `noindex, follow` mit selbstreferenzierendem Canonical | `cms-page.tsx` |
| I-11 Widerrufsformular | nicht umgesetzt (P3, ohne Suchintention; Entscheidung noindex vs. Sitemap offen) | – |
| I-9, I-12, I-13, I-EXT | extern bzw. bewusst nicht | Abschnitt 8 |

Neue fremdsprachige Titles/Descriptions sind KI-formuliert → muttersprachlich gegenlesen (Abschnitt 8).

## 1. Kurzfazit

Die mehrsprachige Grundtechnik ist **sauber**: 25 Live-Sprachen, eigene Präfixe mit übersetzten ersten
Pfadsegmenten, selbstreferenzierende Canonicals pro Sprache, vollständige und reziproke hreflang-Sets
(27 Sprachcodes + `x-default`) auf allen übersetzten Seiten und in der Sitemap, übersetzte Titles,
Descriptions, Produkttexte, Kategorien, Anlässe und FAQs. Interne Links bleiben in der Sprache.

Die Wachstumsbremsen liegen woanders:

1. **234 fremdsprachige Themenseiten sind für Google praktisch unsichtbar** – nicht in der Sitemap,
   von keiner Shop-Seite verlinkt (nur untereinander), ohne hreflang-Verknüpfung zum deutschen
   Gegenstück. Genau diese Seiten tragen die Kern-Keywords jeder Sprache
   („доставка цветов вена“, „viyana'ya çiçek gönder“, „livrare flori viena“, „send flowers to vienna“).
2. **Strukturierte Daten zeigen auf deutsche bzw. nicht existierende URLs** (BreadcrumbList auf allen
   Nicht-DE-Seiten, `Product.offers.url`; auf fremdsprachigen Themenseiten sogar auf 404-URLs).
3. **Startseiten-Titles beginnen überall mit der unbekannten Marke** („Blumora – …“) statt mit dem
   Keyword; FR-Startseite ohne „Autriche“ (Verwechslung mit Vienne/Frankreich).
4. Kleinere Punkte: doppelte Marke im Title (14 Themenseiten IT/FI/SQ/CS + Kontaktseiten),
   `x-default` → Deutsch statt Englisch, Sprachwahl nicht als crawlbarer Link, Altdomain-Weiterleitung
   mit zwei Sprüngen.

---

## 2. Sprachkonfiguration (Ist-Stand)

Quelle: `src/i18n/config.ts`, `src/i18n/paths.ts`.

| Code | Sprache | `<html lang>` | hreflang | URL-Beispiel Shop | Themenseiten |
|---|---|---|---|---|---|
| de | Deutsch (Standard, ohne Präfix) | de-AT | de, x-default | `/blumen` | 41 |
| en | Englisch | en | en | `/en/flowers` | 10 |
| tr | Türkisch | tr | tr | `/tr/cicekler` | 12 |
| bks | Bosnisch/Kroatisch/Serbisch | hr | bs, hr, sr | `/bks/cvijece` | 12 |
| uk | Ukrainisch | uk | uk | `/uk/kvity` | 12 |
| ru | Russisch | ru | ru | `/ru/cvety` | 12 |
| pl | Polnisch | pl | pl | `/pl/kwiaty` | 12 |
| ro | Rumänisch | ro | ro | `/ro/flori` | 12 |
| hu | Ungarisch | hu | hu | `/hu/viragok` | 12 |
| ar | Arabisch (RTL) | ar | ar | `/ar/flowers` (EN-Segmente) | 11 |
| bg | Bulgarisch | bg | bg | `/bg/tsvetya` | 10 |
| fa | Persisch (RTL) | fa | fa | `/fa/flowers` (EN-Segmente) | 10 |
| sk | Slowakisch | sk | sk | `/sk/kvety` | 11 |
| it | Italienisch | it | it | `/it/fiori` | 11 |
| fr | Französisch | fr | fr | `/fr/fleurs` | 10 |
| es | Spanisch | es | es | `/es/flores` | 10 |
| ce | Tschetschenisch | ce | ce | `/ce/flowers` (EN-Segmente) | 9 |
| sq | Albanisch | sq | sq | `/sq/lule` | 6 |
| sv | Schwedisch | sv | sv | `/sv/blommor` | 6 |
| no | Norwegisch (Bokmål) | nb | no | `/no/blomster` | 6 |
| da | Dänisch | da | da | `/da/blomster` | 6 |
| fi | Finnisch | fi | fi | `/fi/kukat` | 6 |
| nl | Niederländisch | nl | nl | `/nl/bloemen` | 6 |
| cs | Tschechisch | cs | cs | `/cs/kvetiny` | 6 |
| sl | Slowenisch | sl | sl | `/sl/cvetje` | 6 |

(Themenseiten-Anzahl für die Nicht-DE-Sprachen gezählt aus `content/landing-pages-{locale}.json`,
Summe 234; einzelne Zahlen können live abweichen, wenn im Admin Seiten ergänzt wurden.)

**Griechisch ist keine Shop-Sprache.** `el` steht weder in `LOCALES` noch in `LIVE_LOCALES`,
es gibt keine `messages/el`, keine `i18n-el.json`, kein hreflang `el`. Live geprüft:
`https://blumora.at/el` und `https://blumora.at/gr` → **404** (noindex). Griechischsprachige Nutzer
bekommen über hreflang die `x-default`-Version (heute Deutsch, siehe Befund I-6). Eine griechische
Version ist ohne Nachfragedaten nicht empfohlen.

Slugs: Nur das erste Pfadsegment ist übersetzt. Kategorie-, Anlass- und Produkt-Slugs bleiben deutsch
(`/en/flowers/rosen`, `/en/occasions/geburtstag`, `/tr/urun/red-passion`). Das ist ein schwaches
Ranking-Signal; eine Umstellung (301 für ~2.400 URLs) lohnt sich derzeit **nicht** (siehe I-12).

---

## 3. Technische Prüfung (live, 2026-12-04/05)

Stichprobe: 47 URLs per `curl` (Startseiten, Shop, Kategorie, Anlass, Produkt, Themenseiten, Lieferung,
Kontakt, FAQ, Rechtstexte, Filter-URL, Redirect-Fälle) in de, en, tr, ru, ro, bg, it, es, uk, pl, ar,
fi, sq, bks, fr, hu, ce, plus `https://blumora.at/sitemap.xml` (2.646 URLs, vollständig ausgewertet)
und `bloomery.at`.

| Prüfpunkt | Ergebnis | Beleg |
|---|---|---|
| hreflang vollständig | **OK** für übersetzte Seiten: 28 Einträge (25 Sprachen, BKS als bs/hr/sr, plus x-default) | z. B. `/en`, `/tr/urun/red-passion`, `/ru/cvety/rosen`, `/bks/proizvod/red-passion` |
| hreflang reziprok | **OK** – jede Seite erzeugt dasselbe Set aus `languageAlternates()` (`src/lib/metadata.ts`); in der Sitemap enthält jedes `<url>` mit Alternates sich selbst (0 Fehler von 2.600) | Sitemap-Auswertung |
| x-default | vorhanden, zeigt auf Deutsch (`https://blumora.at`, `/blumen` …) | `/en/flowers` → x-default `/blumen` |
| Canonical selbstreferenzierend | **OK** auf allen geprüften Sprachseiten; kein Canonical über Sprachgrenzen hinweg | `/it/prodotto/red-passion` → canonical `/it/prodotto/red-passion` |
| Canonical sprachübergreifend | nur Rechtstexte: `/en/impressum`, `/en/agb` → canonical `/impressum`, `/agb` **plus** `noindex` | gewollt (Rechtstexte nur DE), Mischsignal siehe I-10 |
| Filter-URLs | `noindex, follow`, Canonical auf saubere URL, ohne hreflang | `/en/flowers?farbe=rot` |
| Lokalisierte Pfade | **OK**; deutsche Segmente unter Fremdsprache → 308 | `/en/blumen` → `/en/flowers`, `/de/blumen` → `/blumen` |
| Titles/Descriptions übersetzt | **OK** – keine deutschen Reste in Title/Description der Stichprobe | alle 47 URLs |
| Produkttexte übersetzt | **OK** – Repo: 73/73 Produkte in allen 24 Übersetzungen mit Beschreibung + SEO-Title; live: EN/TR/RU/RO/BG/IT/ES/UK/AR/BKS-Produktseite vollständig übersetzt. Produktnamen bleiben bewusst Markennamen („Klassiker der Liebe – Red Roses“) | `content/i18n-*.json`, `/en/product/red-passion` |
| Deutsche Reste im sichtbaren Text | nur Kundenbewertungen ohne Übersetzung (korrekt als „Original language: German“ markiert) und deutsche Produktnamen | `/en`, `/tr` |
| `<html lang>`, `og:locale` | **OK** je Sprache | `/bks/...` → `lang="hr"`, `og:locale` `bs_BA` |
| Interne Links bleiben in der Sprache | **OK** – auf tr/ru/ro/bg/it/es-Startseite kein einziger Link in eine andere Sprache (außer Assets) | Link-Auswertung |
| Sprachumschalter | Links werden erst beim Öffnen des Menüs gerendert (Client-Komponente) → für Crawler nicht sichtbar | `src/components/layout/language-switcher.tsx` |
| Sitemap mehrsprachig | übersetzte Seiten: je 104 URLs × 24 Sprachen + 150 DE = 2.646, alle mit `xhtml:link`-Alternates | `sitemap.xml` |
| Sitemap – fremdsprachige Themenseiten | **fehlen komplett** (0 von 234) | `grep` nach `send-flowers-vienna`, `viyanaya-cicek-gonder` → 0 |
| Themenseiten verlinkt | **nein** – 0 Links von den Startseiten en/tr/ru/it/es/ro/bg; nur Querverweise unter Themenseiten derselben Sprache | Link-Auswertung |
| Strukturierte Daten | **fehlerhafte URLs** auf allen Nicht-DE-Seiten | siehe I-2 |
| Doppelte Marke im Title | 14 Themenseiten + 24 Kontaktseiten | `/it/consegna-fiori-vienna` → „… \| Blumora \| Blumora“ |
| Altdomain | `bloomery.at/en/flowers` → 308 `blumora.at/en/blumen` → 308 `/en/flowers` (2 Sprünge); `bloomery.at/` → `/de` → `/` | curl |

---

## 4. Befunde und Maßnahmen

### I-1 (P0) – Fremdsprachige Themenseiten in Sitemap, hreflang-Gruppen und interne Links

**Beleg:** `src/app/sitemap.ts` ruft `getLandingPages()` ohne Locale (nur DE). Live-Sitemap: 0 der 234
Seiten. Startseiten en/tr/ru/it/es/ro/bg verlinken keine Themenseite. `/en/send-flowers-vienna`,
`/en/same-day-flower-delivery-vienna` werden nur von anderen EN-Themenseiten verlinkt (Insel ohne
Eingang). Die Seiten haben `hreflang count: 0`.

**Fix (Code):**
1. `src/app/sitemap.ts`: für jede Live-Sprache ≠ de `getLandingPages(locale)` laden und
   `abs(localizePath(locale, "/" + slug))` aufnehmen (ohne Alternates, solange keine Gruppe existiert –
   siehe Punkt 3). Unit-Test (`tests/unit/sitemap.test.ts`, neu): Sitemap enthält
   `https://blumora.at/en/send-flowers-vienna` und `https://blumora.at/tr/viyanaya-cicek-gonder`,
   enthält keine URL doppelt.
2. Interne Links: pro Sprache auf der Startseite (und im Footer) einen Block „Beliebte Themen“ mit den
   4–6 Kernseiten dieser Sprache (Lieferung, Same Day, aus dem Ausland, Florist, Rosen, Trauer).
   Datenquelle: `getLandingPages(locale)` + feste Reihenfolge über ein neues optionales Feld (Punkt 3).
   Überschrift mit vorhandenem Key prüfen (`m.content.landing.*`); neuer Key → alle 25
   `src/i18n/messages/*` (tsc erzwingt das).
3. **hreflang zwischen gleichwertigen Themenseiten** (neu, optional aber empfohlen): Die sechs
   Kernseiten existieren in fast jeder Sprache mit derselben Suchintention
   (z. B. Same Day: `/blumen-heute-liefern-wien` ↔ `/en/same-day-flower-delivery-vienna` ↔
   `/tr/viyana-ayni-gun-cicek-teslimati` ↔ `/ru/dostavka-cvetov-v-den-zakaza` ↔ …). Google erlaubt
   hreflang zwischen inhaltlich gleichwertigen Seiten, sie müssen keine wörtlichen Übersetzungen sein.
   Umsetzung: optionales Feld `group?: string` an `LandingPage` (`src/types/index.ts`), Werte
   `delivery | same-day | from-abroad | florist | roses | funeral`; `generateMetadata` in
   `src/app/[locale]/(shop)/[slug]/page.tsx` baut daraus `alternates.languages` über alle Sprachen,
   die eine Seite derselben Gruppe haben (plus `x-default`, siehe I-6). Gleiches Set in der Sitemap.
   Weil Produktion Postgres nutzt: Content-Migration `2026-12-05-seo-landing-groups`
   (`transform` je Dokument `landing-pages` und `landing-pages-{locale}`: `group` nur setzen, wenn
   der Slug in einer festen Zuordnungstabelle steht und das Feld fehlt) + Unit-Test in
   `tests/unit/content-migrations.test.ts`. Seiten ohne Gruppe bleiben ohne hreflang (wie heute).
   Zuordnungstabelle siehe Abschnitt 6 (Spalte „Gruppe“).

**Wirkung:** Entdeckung und Indexierung der eigentlichen Keyword-Seiten in 24 Sprachen; Google kann
pro Sprache die richtige Version ausspielen. Größter Einzelhebel für die nicht-deutschen 43 % des
Umsatzes. **Aufwand:** M.

### I-2 (P1) – Strukturierte Daten mit deutschen bzw. 404-URLs

**Beleg (live):**
- `/en/send-flowers-vienna` → BreadcrumbList-Item `https://blumora.at/send-flowers-vienna` → **404**.
  Gleich bei `/tr/viyanaya-cicek-gonder` (→ `https://blumora.at/viyanaya-cicek-gonder`).
- `/en/product/red-passion`, `/ru/tovar/red-passion`: Breadcrumb `https://blumora.at/`, `/blumen`,
  `/blumen/rosen`, `/produkt/red-passion` (deutsche URLs) und `Product.offers.url`
  `https://blumora.at/produkt/red-passion`.
- `/en/flowers/rosen`, `/en/occasions/geburtstag`: Breadcrumb auf `/blumen/rosen`, `/anlaesse/geburtstag`.

**Ursache:** `breadcrumbLd()` und `productLd()` in `src/lib/seo.tsx` hängen deutsche Pfade an
`siteUrl`, ohne `localizePath`. Aufrufer: `src/components/shop/shop-page.tsx:22`,
`src/app/[locale]/(shop)/[slug]/page.tsx:68`, `produkt/[slug]/page.tsx:53-54`,
`anlaesse/[slug]/page.tsx:58`, `anlaesse/(index)/page.tsx:28`, `lieferung`, `faq`, `kontakt`,
`ueber-uns`, `firmenkunden`, `anfrage`, `geschenkfinder`, `geschenksets`, `erinnerung`, `blumen-abo`.

**Fix:** `breadcrumbLd(items, settings, locale)` und `productLd(product, settings, locale)` mit
`localizePath(locale, url)` für relative URLs; Locale aus `getI18n()`/`currentLocale()` übergeben.
Unit-Test (`tests/unit/seo.test.ts`, neu): `breadcrumbLd([{name:"x", url:"/send-flowers-vienna"}], s, "en")`
→ `https://blumora.at/en/send-flowers-vienna`; `productLd(p, s, "tr").offers.url` →
`https://blumora.at/tr/urun/<slug>`. **Aufwand:** S. **Wirkung:** korrekte Breadcrumbs im Snippet der
richtigen Sprache, keine 404-Signale, konsistente Signale Canonical ↔ strukturierte Daten.

### I-3 (P1) – Startseiten-Titles: Keyword zuerst, Marke zuletzt; FR mit „Autriche“

**Beleg:** Alle 25 Startseiten beginnen mit „Blumora – …“ (`settings.seo.defaultTitle` und
`i18n-{locale}.settings.seo.defaultTitle`, gerendert mit `absoluteTitle: true` in
`src/app/[locale]/(shop)/page.tsx:36`). Die Marke ist neu und wird (noch) nicht gesucht; die
EN-Startseite steht bei „flower delivery vienna austria“ auf 24,4. FR: „Blumora – livraison de fleurs
à Vienne“ – ohne „Autriche“ ist „Vienne“ mehrdeutig (Stadt und Département in Frankreich).

**Fix:** neue Startseiten-Titles laut Abschnitt 6 (Keyword vorne, „| Blumora“ am Ende). Umsetzung per
Content-Migration `2026-12-05-seo-home-titles` (`replace` in `settings` bzw. `i18n-{locale}` – exakter
alter Text → neuer Text, damit Admin-Änderungen nicht überschrieben werden) + Unit-Test.
Descriptions über 160 Zeichen (fr 187, ro 183, fi 182, ce 181, da 179) dabei kürzen.
**Aufwand:** S. **Wirkung:** bessere Relevanz/CTR für das wichtigste generische Keyword je Sprache.

### I-4 (P1) – Kannibalisierung Startseite ↔ „Lieferung“-Themenseite in jeder Sprache

**Beleg:** In fast jeder Sprache zielen Startseite und erste Themenseite auf dasselbe Keyword:
`/ru` „доставка цветов по Вене“ vs. `/ru/dostavka-cvetov-vena` „Доставка цветов Вена – …“;
`/en` „Flower Delivery in Vienna, Austria“ vs. `/en/send-flowers-vienna` „Send Flowers to Vienna,
Austria – Flower Delivery“; `/ro` vs. `/ro/livrare-flori-viena`; `/bg` vs. `/bg/dostavka-na-tsvetya-viena`;
`/it` vs. `/it/consegna-fiori-vienna`.

**Regel (für alle Sprachen gleich):**
- **Startseite** = generisch-transaktional („Blumenlieferung Wien“, „flower delivery vienna“).
- **„Lieferung“-Themenseite** (Gruppe `delivery`) = Ablauf/Kosten/Zeiten/Bezirke („wie funktioniert
  es, was kostet es“) bzw. bei EN die Absender-Perspektive („send flowers to vienna“).
- **„Aus dem Ausland“** (Gruppe `from-abroad`) = Absender im Herkunftsland.
- Startseite verlinkt die Themenseite mit beschreibendem Anker; Themenseite verlinkt zurück zum Shop.
Welche URL heute Impressionen bekommt, vorher in Search Console prüfen (Seite × Suchanfrage).
Title-Vorschläge in Abschnitt 6 folgen dieser Regel. **Aufwand:** S (Texte) + Migration.

### I-5 (P2) – Doppelte Marke im Title

**Beleg:** `/it/consegna-fiori-vienna` → „Consegna fiori a Vienna – bouquet a domicilio | Blumora | Blumora“;
`/fi/laheta-kukkia-wieniin` → „… | Blumora | Blumora“; `/sq/lule-ne-vjene-nga-shqiperia-kosova` →
„… – Blumora | Blumora“. Betroffen laut Repo: 11 IT-, 2 FI-, 1 SQ-, 1 CS-Themenseite. Kontaktseiten
aller Sprachen: „Contact – Blumora Vienna, Austria | Blumora“.

**Fix:** In `pageMetadata()` (`src/lib/metadata.ts`) eine abschließende Marke entfernen, bevor das
Template sie anhängt: `title.replace(/\s*[|–-]\s*Blumora\s*$/u, "")` (nur wenn nicht `absoluteTitle`).
Schützt auch vor künftigen Admin-Eingaben, braucht keine Migration. Unit-Test in
`tests/unit/metadata.test.ts` (neu). Kontaktseiten-Titles optional per Migration auf
„Kontakt – Blumenversand Wien“ / „Contact – Flower Delivery Vienna“ usw. **Aufwand:** S.

### I-6 (P2) – `x-default` auf Englisch statt Deutsch

**Beleg:** `languageAlternates()` setzt `x-default` = deutscher Pfad; Sitemap ebenso. `x-default`
greift nur für Nutzer, deren Sprache **keine** der 25 ist (z. B. Griechisch, Portugiesisch,
Chinesisch, Japanisch, Hebräisch). Deutsch- und Englischsprachige sind davon nicht betroffen, sie haben
eigene hreflang-Einträge. Für internationale Absender ohne eigene Sprachversion ist Englisch die
verständlichere Rückfallsprache (Hypothese, aber Google-Empfehlung: x-default = sprachneutrale bzw.
breiteste Version).

**Fix:** `x-default` → `localizePath("en", path)` in `src/lib/metadata.ts` und `src/app/sitemap.ts`
(nur wenn `en` in den Locales der Seite ist; sonst DE). Unit-Test. **Risiko:** gering; keine Änderung
an Canonicals. **Aufwand:** S. Entscheidung Inhaber (Marke ist österreichisch).

### I-7 (P2) – Sprachumschalter als crawlbare Links

**Beleg:** `language-switcher.tsx` rendert die `<a>`-Liste erst nach Klick. hreflang deckt die
Zuordnung ab; zusätzliche echte Links zwischen den Sprachversionen helfen bei der Entdeckung
(Google-Empfehlung „Link zu jeder Sprachversion“).

**Fix:** Im Footer eine kompakte, sichtbare Liste der 25 Sprachen (Name in der eigenen Sprache,
`hrefLang`/`lang`-Attribute), verlinkt auf `switchLocalePath(pathname, l)` – das Footer ist
Server-Komponente; der Pfad kommt aus dem bestehenden Header-/Proxy-Mechanismus (prüfen, ob
`x-pathname` o. ä. verfügbar ist; sonst Startseiten der Sprachen verlinken). Kein neuer Message-Key
nötig, wenn `m.common.languageLabel` als Überschrift reicht. **Aufwand:** S.

### I-8 (P2) – llms.txt nur auf Deutsch

**Beleg:** `https://blumora.at/llms.txt` enthält keine einzige URL einer anderen Sprache. Umami zeigt
relevanten Traffic von `utm_source=chatgpt.com`; 43 % des Umsatzes kommen aus nicht-deutschen
Shop-Versionen.

**Fix:** In `src/lib/llms-data.ts` einen sachlichen Abschnitt „Sprachen“ mit den 25 Startseiten-URLs
und für EN die Kernseiten (`/en/flowers`, `/en/delivery`, `/en/same-day-flower-delivery-vienna`,
`/en/send-flowers-from-abroad`) ergänzen. Nur Fakten, keine Anweisungen an KI-Systeme. **Aufwand:** S.

### I-9 (P2) – Kundenbewertungen auf Fremdsprachen-Seiten teils unübersetzt

**Beleg:** `/en`, `/tr`: mehrere Bewertungen nur im deutschen Original („Original language: German“).
Das System (`src/lib/review-translations.ts`, Dokument `review-translations`) kann übersetzen und kennzeichnet
Übersetzungen korrekt. Repo enthält Übersetzungen für 2 Bewertungen; live sind mehr Bewertungen
sichtbar.
**Fix:** neue Bewertungen im Admin für mindestens EN (danach TR, RU, UK, BKS, RO) übersetzen;
Übersetzung bleibt als solche gekennzeichnet. Keine Bewertung erfinden oder umformulieren.
**Aufwand:** S (redaktionell, kein Code).

### I-10 (P3) – Rechtstexte in Fremdsprachen: noindex + Canonical auf DE

**Beleg:** `/en/impressum` → `noindex, follow` **und** canonical `https://blumora.at/impressum`.
Google rät, noindex und Canonical auf eine andere URL nicht zu kombinieren. Folge ist gering
(Seiten sind ohnehin nicht im Index), aber jede Seite in 24 Sprachen verlinkt im Footer 4 solcher URLs.
**Fix:** bei `noindex` den Canonical weglassen oder selbstreferenzierend setzen (in den
Rechtstext-Seiten bzw. `pageMetadata`). Alternativ Footer-Rechtslinks in Fremdsprachen direkt auf die
deutschen URLs zeigen lassen. **Aufwand:** S.

### I-11 (P3) – `/{locale}/vertrag-widerrufen` indexierbar mit hreflang, aber nur DE in der Sitemap

**Beleg:** `/en/vertrag-widerrufen` → `index, follow`, 28 hreflang; Sitemap listet nur die DE-URL
(`germanOnly`). Inkonsistent, aber ohne Suchnachfrage. **Fix:** Seite in allen Sprachen
`noindex, follow` (Formularseite ohne Suchintention) oder in der Sitemap `translated()` verwenden.
**Aufwand:** S.

### I-12 (P3) – Deutsche Kategorie-/Anlass-Slugs in Fremdsprachen behalten

`/en/flowers/rosen`, `/en/occasions/geburtstag`, `/ru/povody/geburtstag`: URL-Wörter sind ein sehr
schwaches Signal; Title, H1 und Inhalt sind korrekt übersetzt. Eine Umstellung bräuchte 301 für
~1.000 URLs, neue Tests und würde die gerade erst indexierten URLs neu bewerten lassen.
**Empfehlung:** nicht umstellen. Frühestens neu bewerten, wenn Search Console für EN-Kategorieseiten
Positionen 5–15 zeigt.

### I-13 (P2, extern) – Altdomain: zwei Weiterleitungssprünge, falsche Segmente

**Beleg:** `bloomery.at/en/flowers` → `blumora.at/en/blumen` → `/en/flowers`;
`bloomery.at/produkt/red-passion` → `blumora.at/de/produkt/red-passion` → `/produkt/red-passion`.
254 der 257 externen Links kommen von bloomery.at. **Fix (beim Hoster der Altdomain):** Pfad 1:1
auf `https://blumora.at{pfad}` ohne `/de`-Präfix und ohne Segment-Rückübersetzung weiterleiten.
~~Kein Repo-Fix möglich.~~ **Korrektur 2026-12-05:** Doch – bloomery.at läuft über dasselbe Deployment.
Umgesetzt in `src/proxy.ts` + `src/lib/legacy-host.ts` (ein 301 auf die kanonische URL, `/api` ausgenommen,
Test `tests/unit/legacy-host.test.ts`). Nach dem Deploy per curl prüfen; extern bleibt nur die
Adressänderung in Search Console (docs/seo/OFFPAGE.md, OP-03).

---

## 5. Sprach-Priorisierung

Basis: (1) Inhaber-Daten – EN und DE haben die besten Ranking- und Verkaufsdaten, 43 % des
bezahlten Bestellwerts aus Nicht-DE-Versionen; (2) SERP-Sichtung – in **keiner** der geprüften
Sprachen (tr, ru, ro, bg, it, es, uk, pl) erschien ein Wiener Anbieter mit einer Seite in dieser
Sprache; gefunden wurden fast nur englische Seiten von MO Blumen, internationale Vermittler
(abcFlora, 1stinflowers, FloraQueen, 1-800-Flowers, Anthemion, Fleurop.com) und Wolt-Listings.
Die Konkurrenz in den Muttersprachen ist also dünn (Beobachtung, kein Volumen).

| Prio | Sprachen | Begründung |
|---|---|---|
| 1 | **en**, **de** | Messbare Positionen (EN 24–40, DE 58–76), beste Verkaufsdaten |
| 2 | tr, bks, ru, uk, ro, pl | Große Communities in Wien bzw. viele Absender aus dem Herkunftsland (Hypothese); muttersprachliche Wien-Konkurrenz in der Sichtung nicht vorhanden |
| 3 | hu, bg, sk, cs, it, es, fr, ar, fa | Nachbarländer/Touristen/Absender (Hypothese) |
| 4 | sq, sl, nl, sv, no, da, fi, ce | Kleinere Gruppen; Wert vor allem für Absender aus dem Ausland |

**Vor weiterer Priorisierung (extern):** Umsatz je Shop-Sprache aus den Bestellungen ziehen
(`order.locale` ist in jeder Bestellung gespeichert, siehe `docs/I18N.md`) und Search Console mit
Filter „Seite enthält /{locale}/“ exportieren. Danach diese Tabelle umsortieren.

---

## 6. Keyword-Ziele und Snippet-Vorschläge pro Sprache

Lesehilfe: „Title“ ohne „ | Blumora“ angegeben, wo das Layout die Marke anhängt (also bei allen außer
der Startseite – dort ist der Title absolut und enthält die Marke selbst). Gruppe = vorgeschlagener
Wert für das neue Feld `group` (I-1). „Wie heute“ = bestehender Text ist gut, nicht ändern.

### 6.1 Englisch (en) – Priorität 1

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag | Description-Vorschlag |
|---|---|---|---|---|
| flower delivery vienna austria (SC 24,4), flowers delivery vienna (SC 31,6), flower delivery vienna (SC 35,1) | `/en` | – | **Flower Delivery Vienna, Austria – Same Day & Sundays \| Blumora** (absolut) | Flowers delivered to all 23 districts of Vienna, Austria. Same day: order by 6:30 pm (Sun 5:45 pm), express in 1–2 hours where available. Order in English. |
| order flowers online vienna (SERP-Sichtung: MO Blumen) | `/en/flowers` | – | wie heute: Order Flowers Online for Delivery in Vienna, Austria | wie heute |
| same day flower delivery vienna (SC 40,5), express flower delivery vienna (SERP-Sichtung) | `/en/same-day-flower-delivery-vienna` | same-day | Same-Day & Express Flower Delivery Vienna | Need flowers in Vienna today? Order by 6:30 pm (Sundays 5:45 pm) for same-day delivery; express in 1–2 hours where available. All 23 districts. |
| send flowers to vienna (SERP-Sichtung: abcFlora, Anthemion, MO Blumen) | `/en/send-flowers-vienna` | delivery | Send Flowers to Vienna – How Delivery Works & Costs | Send flowers to anyone in Vienna: pick a date and a one-hour slot (9:00–22:00), delivery fee €0, €4.90 or €7.90 by district. Hand-tied by local florists. |
| send flowers to vienna from usa / uk (Hypothese) | `/en/send-flowers-from-abroad` | from-abroad | Send Flowers to Vienna from the UK, USA or Abroad | Ordering from abroad? Pay online, write in English, choose a delivery slot in Vienna time. Questions answered personally on WhatsApp. |
| florist vienna (SERP-Sichtung) | `/en/florist-vienna` | florist | Online Florist in Vienna – Hand-Tied Bouquets Delivered | Bouquets hand-tied for each order by partner florists in Vienna and delivered by courier – 7 days a week, to all 23 districts. |
| roses delivery vienna (Hypothese) | `/en/roses-delivery-vienna` (Ratgeber) → verlinkt `/en/flowers/rosen` | roses | wie heute | wie heute |
| funeral flowers vienna, funeral wreath vienna (SERP-Sichtung) | `/en/funeral-flowers-vienna` | funeral | wie heute | wie heute |
| flower delivery to hotel vienna (Hypothese; Inhaber: Hotel-Lieferungen) | `/en/flowers-for-hotel-guests-vienna` | – | Flower Delivery to Hotels in Vienna – For Guests | Surprise a guest at their Vienna hotel: we deliver to the reception, 7 days a week, with a one-hour time slot. Ordering in English. |
| get well flowers vienna, flowers to hospital vienna (Hypothese; Inhaber: Krankenhaus-Lieferungen) | `/en/occasions/gute-besserung` | – | Get Well Flowers Vienna – Delivery to Hospitals | Get-well bouquets delivered in Vienna, also to hospitals. Add ward and room at checkout; please check the ward's rules on cut flowers first. |
| valentine's day flowers vienna (Hypothese, Frist: indexiert bis Mitte Jänner) | `/en/valentines-day-flowers-vienna` | – | wie heute | Ergänzen: „14 February 2027 is a Sunday – we deliver on Sundays.“ |

Hinweis EN: Vienna, Virginia/Missouri konkurrieren um „vienna“ (SERP-Sichtung) → „Austria“ in
Title/H1 der Startseite und der Lieferseite behalten.

### 6.2 Deutsch (de) – Priorität 1

Details und Kannibalisierungs-Paare: [KEYWORD-MAPPING.md](./KEYWORD-MAPPING.md) Abschnitt 2/3.
Snippets hier nur für die Seiten mit Gruppe:

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag | Description-Vorschlag |
|---|---|---|---|---|
| blumen bestellen wien (SC 58,6), blumen liefern lassen wien (SERP-Sichtung) | `/` | – | **Blumen bestellen & liefern in Wien – auch sonntags \| Blumora** (absolut, 60 Zeichen) | Frisch gebundene Sträuße in alle 23 Bezirke. Same Day bis 18:30 Uhr (sonntags bis 17:45), Express in 1–2 Stunden je nach Verfügbarkeit. |
| blumenversand wien (SC 66,3) | `/blumenversand-wien` | delivery | Blumenversand Wien: Kosten, Lieferzeiten & Ablauf | So funktioniert der Blumenversand in Wien: Zeitfenster 9–22 Uhr, Liefergebühr 0 / 4,90 / 7,90 € je Bezirk, Same Day bis 18:30 Uhr, auch sonntags. |
| blumen online bestellen wien (SC 76,2) | `/blumen` | – | wie heute | wie heute |
| blumen heute liefern wien, blumen express wien (SERP-Sichtung) | `/blumen-heute-liefern-wien` | same-day | Blumen heute liefern in Wien – Express in 1–2 Stunden | Heute noch Blumen in Wien: bis 18:30 Uhr bestellen (sonntags bis 17:45), Express in 1–2 Stunden je nach Verfügbarkeit. Alle 23 Bezirke. |
| rosen liefern wien (SERP-Sichtung) | `/rosen-liefern` | roses | siehe KEYWORD-MAPPING | – |
| trauerkranz / trauerblumen wien (SERP-Sichtung) | `/blumen/trauer` (keine DE-Themenseite) | funeral (DE-Seite fehlt → DE ohne Eintrag in der Gruppe) | – | – |

DE hat keine Themenseite der Gruppen `from-abroad` und `florist` → diese Gruppen ohne DE-Eintrag
(hreflang verlangt kein Gegenstück in jeder Sprache).

### 6.3 Türkisch (tr) – Priorität 2

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag | Description-Vorschlag |
|---|---|---|---|---|
| viyana çiçek siparişi, viyana çiçek (Hypothese) | `/tr` | – | **Viyana Çiçek Siparişi – Aynı Gün ve Pazar Teslimat \| Blumora** | Viyana'nın 23 bölgesine taze buketler. Aynı gün teslimat için 18:30'a kadar (pazar 17:45) sipariş verin; müsaitliğe göre 1–2 saatte ekspres. |
| viyana'ya çiçek gönder (Hypothese; SERP-Sichtung: keine türkischsprachige Wiener Anbieterseite, Çiçeksepeti nur Türkei) | `/tr/viyanaya-cicek-gonder` | delivery | Viyana'ya Çiçek Gönder – Ücretler, Saatler, Teslimat | Viyana'ya çiçek göndermek nasıl işler: 9:00–22:00 arası bir saatlik zaman aralığı, bölgeye göre 0 / 4,90 / 7,90 € teslimat ücreti, pazar günü de. |
| türkiye'den viyana'ya çiçek gönder, avusturya'ya çiçek gönder (Hypothese) | `/tr/turkiyeden-viyanaya-cicek-gonder` | from-abroad | wie heute | Ergänzen: Türkçe sipariş, online ödeme, WhatsApp üzerinden kişisel destek. |
| viyana aynı gün çiçek (Hypothese) | `/tr/viyana-ayni-gun-cicek-teslimati` | same-day | Viyana Aynı Gün Çiçek Teslimatı – 1–2 Saatte Ekspres | – |
| viyana çiçekçi (Hypothese) | `/tr/viyana-cicekci` | florist | wie heute | – |
| viyana gül gönder | `/tr/viyana-gul-gonder` | roses | wie heute | – |
| viyana cenaze çiçeği / taziye çelengi | `/tr/viyana-cenaze-cicegi` | funeral | wie heute | – |

Saison: Sevgililer Günü (14.02.) – `/tr/sevgililer-gunu-cicek` bis Mitte Jänner verlinken.
Hypothese: Viele türkischsprachige Wiener:innen suchen auch auf Deutsch → DE-Seiten bleiben relevant.

### 6.4 Bosnisch/Kroatisch/Serbisch (bks) – Priorität 2

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag | Description-Vorschlag |
|---|---|---|---|---|
| dostava cvijeća beč (ijekavisch) **und** dostava cveća beč (ekavisch, serbisch) (Hypothese) | `/bks` | – | **Dostava cvijeća Beč – isti dan i nedjeljom \| Blumora** | Svježi buketi u sva 23 bečka okruga. Za isti dan naručite do 18:30 (nedjeljom do 17:45), ekspres za 1–2 sata ako je slobodno. |
| slanje cvijeća u beč (iz srbije, hrvatske, bih) (Hypothese) | `/bks/slanje-cvijeca-u-bec` | from-abroad | wie heute | – |
| cvjećara beč / cvećara beč (Hypothese) | `/bks/cvjecara-bec` | florist | wie heute | – |
| dostava cvijeća isti dan beč | `/bks/dostava-cvijeca-isti-dan` | same-day | wie heute | – |
| | `/bks/dostava-cvijeca-bec` | delivery | Dostava cvijeća u Beču – cijene, termini, okruzi | – |

**Wichtig BKS:** Alle Texte sind ijekavisch („cvijeće“). Serbischsprachige schreiben ekavisch
(„cveće“, „cvećara“). Hypothese: ein natürlicher Satz pro Kernseite, der beide Formen nennt
(z. B. im Intro „cvijeće / cveće“), ohne Keyword-Wiederholung. hreflang `sr` zeigt auf
lateinische Schrift; Serbisch wird auch kyrillisch gesucht („достава цвећа беч“) – keine eigene
Version ohne Nachfragedaten.

### 6.5 Russisch (ru) – Priorität 2

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag | Description-Vorschlag |
|---|---|---|---|---|
| доставка цветов вена (Hypothese; SERP-Sichtung: nur EN-/Vermittlerseiten, MO Blumen hat laut WETTBEWERB.md eine RU-Version) | `/ru` | – | **Доставка цветов в Вене – сегодня и в воскресенье \| Blumora** | Свежие букеты во все 23 района Вены. В день заказа – при заказе до 18:30 (в воскресенье до 17:45), экспресс за 1–2 часа при наличии. |
| заказать цветы в вене / цветы с доставкой вена (Hypothese) | `/ru/dostavka-cvetov-vena` | delivery | Цветы с доставкой в Вене: стоимость, время, районы | Как работает доставка: часовые интервалы с 9:00 до 22:00, стоимость 0 / 4,90 / 7,90 € в зависимости от района, без выходных. |
| отправить цветы в вену из-за границы (Hypothese) | `/ru/cvety-v-venu-iz-za-rubezha` | from-abroad | wie heute | Ergänzen: оплата онлайн, заказ на русском, поддержка в WhatsApp. |
| доставка цветов в день заказа вена | `/ru/dostavka-cvetov-v-den-zakaza` | same-day | wie heute | – |
| цветочный магазин вена | `/ru/cvetochnyj-magazin-vena` | florist | Цветочный магазин в Вене онлайн – букеты с доставкой | – |
| доставка роз вена | `/ru/dostavka-roz-vena` | roses | wie heute | – |
| венки на похороны вена | `/ru/cvety-i-venki-na-pohorony` | funeral | wie heute | – |

Saison (Hypothese): 8 марта ist für RU/UK das wichtigste Blumendatum → `/ru/cvety-na-8-marta`,
`/uk/kvity-na-8-bereznia` ab Mitte Februar auf der Startseite verlinken. Tschetschenischsprachige
suchen vermutlich auf Russisch (Hypothese) → RU-Seiten decken das ab.

### 6.6 Ukrainisch (uk) – Priorität 2

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag |
|---|---|---|---|
| доставка квітів відень (Hypothese; SERP-Sichtung ohne ukrainischsprachigen Anbieter) | `/uk` | – | **Доставка квітів у Відні – сьогодні й у неділю \| Blumora** |
| квіти з україни до відня, надіслати квіти у відень (Hypothese) | `/uk/kvity-z-ukrainy-do-vidnia` | from-abroad | wie heute |
| | `/uk/dostavka-kvitiv-viden` | delivery | Доставка квітів у Відні: вартість, час, райони |
| доставка квітів у день замовлення | `/uk/dostavka-kvitiv-u-den-zamovlennia` | same-day | wie heute |

Hypothese: Ein Teil der ukrainischen Community sucht auf Russisch → beide Versionen pflegen,
keine Zusammenlegung.

### 6.7 Rumänisch (ro) – Priorität 2

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag | Description-Vorschlag |
|---|---|---|---|---|
| livrare flori viena, flori viena (Hypothese; SERP-Sichtung: nur EN/Vermittler) | `/ro` | – | **Livrare flori Viena – în aceeași zi și duminica \| Blumora** | Buchete proaspete în toate cele 23 de districte ale Vienei. Comandă până la 18:30 (duminica 17:45) pentru livrare azi; express în 1–2 ore, după disponibilitate. |
| | `/ro/livrare-flori-viena` | delivery | Livrare flori în Viena: cost, intervale orare, districte | – |
| trimite flori din românia în viena (Hypothese) | `/ro/flori-din-romania-la-viena` | from-abroad | Trimite flori din România la Viena – comandă în română | – |
| florărie viena | `/ro/florarie-viena` | florist | wie heute | – |

Saison (Frist): Dragobete 24.02., 1 Martie, 8 Martie – Seiten existieren; bis Ende Jänner
indexiert und ab Anfang Februar von `/ro` verlinkt.

### 6.8 Polnisch (pl) – Priorität 2

| Keyword (Datenbasis) | URL | Gruppe | Title-Vorschlag |
|---|---|---|---|
| kwiaty wiedeń, dostawa kwiatów wiedeń (Hypothese) | `/pl` | – | **Kwiaty z dostawą w Wiedniu – tego samego dnia \| Blumora** |
| wysłać kwiaty do wiednia, kwiaty z polski do wiednia (Hypothese) | `/pl/kwiaty-z-polski-do-wiednia` | from-abroad | wie heute |
| | `/pl/dostawa-kwiatow-wieden` | delivery | Dostawa kwiatów w Wiedniu: koszt, godziny, dzielnice |
| kwiaciarnia wiedeń | `/pl/kwiaciarnia-wieden` | florist | wie heute |

**Saison-Frist jetzt:** Dzień Babci / Dziadka (21./22.01.) – `/pl/dzien-babci-i-dziadka` ab sofort
indexierbar machen (I-1) und ab ~5.1. auf `/pl` verlinken.

### 6.9 Ungarisch (hu), Bulgarisch (bg), Slowakisch (sk), Tschechisch (cs) – Priorität 3

| Sprache | Keyword (Hypothese) | Startseite – Title-Vorschlag | Gruppen-Zuordnung |
|---|---|---|---|
| hu | virágküldés bécs, virág bécs | **Virágküldés Bécsbe – aznap és vasárnap is \| Blumora** | delivery `viragkuldes-becs`, from-abroad `viragkuldes-magyarorszagrol-becsbe`, florist `viragbolt-becs`, same-day `aznapi-viragkuldes-becs`, roses `rozsa-kuldes-becs`, funeral `temetesi-virag-koszoru-becs` |
| bg | доставка на цветя виена, цветя виена (SERP-Sichtung: keine BG-Anbieterseite) | **Доставка на цветя във Виена – днес и в неделя \| Blumora** | delivery `dostavka-na-tsvetya-viena`, from-abroad `tsvetya-ot-balgariya-do-viena`, florist `tsvetarski-magazin-viena`, same-day `dostavka-v-sashtiya-den-viena`, roses `dostavka-na-rozi-viena`, funeral `tsvetya-i-ventsi-za-pogrebenie` |
| sk | kvety viedeň, donáška kvetov viedeň (Hypothese: „donáška“ ist im Slowakischen gebräuchlich, auf den Seiten steht „doručenie“ – im Text einmal natürlich verwenden) | **Doručenie kvetov vo Viedni – aj v ten istý deň \| Blumora** | delivery `dorucenie-kvetov-viden`, from-abroad `kvety-zo-slovenska-do-viedne`, florist `kvetinarstvo-viden`, same-day `kvety-v-ten-isty-den`, roses `dorucenie-ruzi-viden`, funeral `smutocne-kvety-a-vence` |
| cs | rozvoz květin vídeň, poslat květiny do vídně | **Rozvoz květin ve Vídni – ještě dnes i v neděli \| Blumora** | delivery `rozvoz-kvetin-viden`, from-abroad `kvetiny-z-ceska-do-vidne` (Title ohne „– Blumora“, I-5), florist `kvetinarstvi-viden`, same-day `kvetiny-jeste-dnes-viden`, roses `doruceni-ruzi-viden`, funeral `smutecni-kytice-a-vence-viden` |

### 6.10 Italienisch (it), Spanisch (es), Französisch (fr) – Priorität 3

| Sprache | Keyword (Datenbasis) | Startseite – Title-Vorschlag | Weitere Maßnahmen |
|---|---|---|---|
| it | consegna fiori vienna, inviare fiori a vienna, fiorista vienna (SERP-Sichtung: nur EN/Vermittler) | **Consegna fiori a Vienna – in giornata e la domenica \| Blumora** | Doppelte Marke in 11 Themenseiten (I-5). Gruppen: delivery `consegna-fiori-vienna`, from-abroad `inviare-fiori-a-vienna`, florist `fiorista-vienna`, same-day `consegna-fiori-in-giornata-vienna`, roses `consegna-rose-vienna`, funeral `fiori-funebri-vienna` |
| es | enviar flores a viena, flores a domicilio viena, floristería viena (SERP-Sichtung: Fleurop.com/es, abcFlora) | **Enviar flores a Viena (Austria) – hoy y en domingo \| Blumora** | Gruppen: delivery `enviar-flores-viena`, from-abroad `enviar-flores-desde-espana-latinoamerica`, florist `floristeria-viena`, same-day `flores-en-el-dia-viena`, roses `enviar-rosas-viena`, funeral `flores-funebres-viena` |
| fr | livraison fleurs vienne autriche, envoyer des fleurs à vienne (Hypothese) | **Livraison de fleurs à Vienne (Autriche) – 7 j/7 \| Blumora** | Startseite heute ohne „Autriche“ (I-3). Gruppen: delivery `livraison-fleurs-vienne`, from-abroad `envoyer-fleurs-vienne`, florist `fleuriste-vienne`, same-day `livraison-fleurs-jour-meme-vienne`, roses `livraison-roses-vienne`, funeral `fleurs-deuil-vienne` |

Description-Muster (für alle drei, Fakten wie in 6.1): „[Lieferung] in alle 23 Bezirke von Wien.
Bestellung bis 18:30 Uhr (sonntags 17:45) für heute; Express in 1–2 Stunden nach Verfügbarkeit.“

### 6.11 Arabisch (ar), Persisch (fa) – Priorität 3

| Sprache | Keyword (Hypothese) | Startseite – Title-Vorschlag | Gruppen |
|---|---|---|---|
| ar | توصيل ورد فيينا، ورد فيينا، محل ورد فيينا | **توصيل ورد في فيينا – في نفس اليوم ويوم الأحد \| Blumora** | delivery `tawsil-ward-vienna`, from-abroad `irsal-ward-ila-vienna`, florist `mahal-ward-vienna`, same-day `tawsil-ward-nafs-alyawm`, roses `ward-ahmar-vienna`, funeral `ward-taziya-vienna` |
| fa | ارسال گل در وین، گل فروشی وین | **ارسال گل در وین – همان روز و یکشنبه \| Blumora** | delivery `ersal-gol-dar-vien`, from-abroad `ersal-gol-be-vien-az-kharej`, florist `gol-forushi-vien`, same-day `ersal-gol-haman-ruz-vien`, roses `ersal-roz-dar-vien`, funeral `gol-va-taj-gol-tarhim-vien` |

RTL-Titles mit lateinischer Marke: im Browser-Tab prüfen, ob die Reihenfolge lesbar bleibt.

### 6.12 Kleine Sprachen (sq, sl, nl, sv, no, da, fi, ce) – Priorität 4

Fokus: Absender aus dem Herkunftsland. Startseiten-Title nach Muster „[Blumen senden nach Wien] –
[heute & sonntags] | Blumora“; nur ändern, wenn ohnehin eine Migration für I-3 läuft.

| Sprache | Kern-Keyword (Hypothese) | Startseite – Title-Vorschlag | Hinweise |
|---|---|---|---|
| sq | dërgo lule në vjenë | **Dërgo lule në Vjenë – sot dhe të dielën \| Blumora** | `lule-ne-vjene-nga-shqiperia-kosova`: „– Blumora“ entfernen (I-5) |
| sl | dostava cvetja dunaj / rože dunaj | **Dostava rož na Dunaju – isti dan in ob nedeljah \| Blumora** | Hypothese: Standard „cvetje“ und umgangssprachlich „rože“ – beide im Intro einmal |
| nl | bloemen versturen wenen, bloemen bezorgen wenen | **Bloemen bezorgen in Wenen – vandaag en op zondag \| Blumora** | |
| sv | skicka blommor till wien | **Skicka blommor till Wien – samma dag och söndag \| Blumora** | |
| no | sende blomster til wien | **Send blomster til Wien – samme dag og søndag \| Blumora** | |
| da | send blomster til wien | **Send blomster til Wien – samme dag og søndag \| Blumora** | |
| fi | lähetä kukkia wieniin, kukkalähetys wien | **Lähetä kukkia Wieniin – samana päivänä \| Blumora** | 2 Themenseiten mit doppelter Marke (I-5) |
| ce | – | wie heute | Google-Suche vermutlich auf Russisch (Hypothese); Wert eher über Empfehlungen/Messenger |

Für alle Sprachen gilt die Gruppen-Zuordnung analog: die 6 Kernseiten in der Reihenfolge der Datei
(`content/landing-pages-{locale}.json`, Position 1–6: delivery, from-abroad, florist, same-day, roses,
funeral). Vor der Migration jede Zuordnung per Slug prüfen, nicht per Position.

---

## 7. Umsetzungsreihenfolge

1. **I-1** Sitemap + interne Links + hreflang-Gruppen der Themenseiten (P0, M).
2. **I-2** Strukturierte Daten lokalisieren (P1, S).
3. **I-3/I-4** Startseiten-Titles + Lieferseiten-Titles EN, DE, dann TR, BKS, RU, UK, RO, PL
   (eine Content-Migration, P1, S).
4. **I-5** Marken-Dopplung im Code abfangen (P2, S).
5. **I-6/I-7/I-8** x-default EN (nach Inhaber-OK), Sprachliste im Footer, llms.txt-Sprachabschnitt (P2, S).
6. **I-9** Bewertungen übersetzen (redaktionell).
7. **I-10/I-11** Aufräumen (P3).

Jede Code-Änderung mit Unit-Test; Content-Änderungen nur per Migration in
`src/lib/content-migrations.ts` (eindeutige ID `2026-12-05-seo-…`), da Produktion Postgres nutzt.

## 8. Offene externe Aktionen

- Search Console: Leistung mit Dimension **Seite × Suchanfrage**, je Sprachpfad gefiltert, exportieren;
  danach Datenbasis „Hypothese“ in Abschnitt 6 ersetzen.
- Search Console: nach I-1 Sitemap neu einreichen; je Sprache die Lieferseite und die
  „aus dem Ausland“-Seite per URL-Prüfung zur Indexierung anmelden (EN, TR, RU, UK, BKS, RO, PL zuerst).
- Search Console → „Internationale Ausrichtung“ gibt es nicht mehr; hreflang-Fehler im Bericht
  „Seiten“ bzw. per URL-Prüfung kontrollieren.
- Google Ads: Suchbegriff-Bericht wöchentlich exportieren, nach Sprache filtern.
- Umsatz je `order.locale` und je Rechnungsland auswerten → Sprach-Prioritäten (Abschnitt 5) bestätigen.
- Muttersprachliches Gegenlesen der neuen Titles/Descriptions (besonders tr, bks, ru, uk, ro, pl, ar, fa).
- Altdomain bloomery.at: nach dem Deploy prüfen, dass `bloomery.at/en/flowers` in **einem** 301 auf `blumora.at/en/flowers` geht (I-13, im Repo umgesetzt); dann Adressänderung in Search Console.
- Inhaber-Entscheidung: `x-default` auf Englisch (I-6).

## Quellen der SERP-Sichtung (2026-12-04/05, US-basierte Websuche)

Gesucht: „viyana çiçek gönder“, „avusturya'ya çiçek gönderme viyana çiçekçi“, „доставка цветов вена
австрия“, „доставка квітів Відень“, „livrare flori viena austria“, „доставка на цветя виена“,
„consegna fiori vienna austria“, „enviar flores a viena austria“, „kwiaty Wiedeń dostawa wysłać kwiaty
do Wiednia“, „flower delivery vienna same day“. Wiederkehrende Ergebnisse:

- [MO BLUMEN – Flower Delivery Vienna](https://www.moblumen.com/en/pages/blumen-liefern-wien)
- [MO BLUMEN – Sending a Bouquet to Vienna](https://www.moblumen.com/en/blogs/flower-knowledge/send-flower-bouquet-vienna)
- [abcFlora – Send flowers to Vienna, Austria](https://abcflora.com/collections/send-flowers-to-vienna-austria)
- [1stinflowers – Vienna Florist](https://1stinflowers.com/euro_city_U-Z/flowers_Vienna.html)
- [FloraQueen – Send flowers to Austria](https://floraqueen.com/send-flowers-to-austria)
- [Fleurop.com (es) – Austria](https://fleurop.com/es/spring-meadow-arrangement-to-austria-atn78808)
- [Fleurop Austria – Garantiezeiten](https://fleurop.at/en/s/guarantee-times)
- [Anthemion – Send flowers to Vienna](https://anthemionflowers.com/AT_en/send-flowers-to-europe/send-flowers-to-vienna-austria.html)
- [1-800-Flowers – Austria](https://www.1800flowers.com/austria)
- [Wolt – Blumen Bella Wien](https://wolt.com/en/aut/vienna/venue/blumen-bella)
- [Çiçeksepeti](https://www.ciceksepeti.com/tum-urunler) (liefert innerhalb der Türkei)

In keiner Sprachsuche erschien eine muttersprachliche Seite eines Wiener Anbieters. Das ist eine
Beobachtung aus einer US-basierten Suche, kein Beleg für die Lage auf google.at.

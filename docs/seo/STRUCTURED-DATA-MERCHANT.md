# Strukturierte Daten & Google Merchant Center – Analyse und Umsetzungsplan

Stand: 2026-12-05 (Analyse). Code-Stand: Branch `claude/seo-growth-engine` (= Live-Shop).

> **Umsetzungsstand 2026-12-05:** 3.1–3.4 und der Feed (Abschnitt 4) sind umgesetzt – Details, Env-Variable und
> Einrichtungsschritte in `docs/seo/MERCHANT-CENTER.md`. Abweichungen: Feed-Doku dort statt `docs/MERCHANT-FEED.md`;
> Varianten-Vorauswahl über `useSyncExternalStore` (`src/hooks/use-size-from-url.ts`) statt `useEffect`+`setState`
> (gleiches Verhalten, ohne Suspense); Breadcrumbs auch auf Shop- und Anlass-Seiten mit Start-Ebene.
> Offen: Rückgabe-Override Topfpflanzen (Inhaberbestätigung), E2E noch nicht ausgeführt.
Live geprüft (curl, Stichprobe): `/`, `/en`, `/lieferung`, `/blumenversand-wien`, `/produkt/red-rose-bouquet`,
`/en/product/red-rose-bouquet`, `/sitemap.xml` (2.646 `<loc>`).

---

## 1. Inventar: JSON-LD heute

Alle Helfer in `src/lib/seo.tsx` (`organizationLd`, `productLd`, `breadcrumbLd`, `faqLd`, `JsonLd`).

| Seite | Typen | Datei |
|---|---|---|
| Startseite (jede Sprache) | `OnlineStore` | `src/app/[locale]/(shop)/page.tsx:75` |
| Produktseite | `Product` + `AggregateOffer`, `BreadcrumbList` | `produkt/[slug]/page.tsx:53-54` |
| Themen-/Landingpages | `BreadcrumbList` (nur 1 Ebene), `FAQPage` | `[slug]/page.tsx:68-69` |
| `/faq`, `/lieferung` | `FAQPage`, `BreadcrumbList` | `faq/page.tsx:126`, `lieferung/page.tsx:136-140` |
| Kategorie/Shop, Anlässe, Kontakt, Firmenkunden, Anfrage, Über uns, Abo, Geschenksets, Geschenkfinder, Erinnerung | `BreadcrumbList` | jeweilige `page.tsx` |

Nicht vorhanden: `WebSite`, `logo`, `@id`-Verknüpfung, `shippingDetails`/`hasShippingService`,
`hasMerchantReturnPolicy`, `itemCondition`, `ProductGroup`/Varianten, Produkt-Feed.

### Live-Ausgabe (Auszug)

`/produkt/red-rose-bouquet`:
```json
{"@type":"Product","name":"Red Rose Bouquet","sku":"p-red-rose-bouquet",
 "image":[".../red-rose-bouquet-1.jpg",".../red-rose-bouquet-2.jpg"],
 "offers":{"@type":"AggregateOffer","lowPrice":"48.90","highPrice":"250.90","offerCount":6,
           "availability":"https://schema.org/InStock","url":"https://blumora.at/produkt/red-rose-bouquet"}}
```
`/en/product/red-rose-bouquet` (Canonical = `/en/product/red-rose-bouquet`):
```json
"offers":{"url":"https://blumora.at/produkt/red-rose-bouquet"}            ← deutsche URL
BreadcrumbList: "https://blumora.at/blumen", ".../blumen/rosen", ".../produkt/red-rose-bouquet"  ← deutsche URLs
```
`/` und `/en`: `OnlineStore` mit echter Adresse aus den Settings (Bachgasse 22/11, 1160 Wien), E-Mail, Telefon,
`sameAs` (Instagram, X, LinkedIn) – ohne `logo`, ohne `@id`.

### Positiv (behalten)
- `OnlineStore` statt `Florist`/`LocalBusiness` (kein Ladengeschäft, `openingHours` leer) – passt zur Google-Empfehlung
  („OnlineStore … recommended over OnlineBusiness“). Adresse nur, wenn nicht Platzhalter.
- Kein Offer bei `pricePending`; `ordersPaused()` → `OutOfStock`.
- Keine erfundenen Bewertungen: `aggregateRating` nur aus `product.rating` (in Repo-Content nirgends gesetzt, live
  nicht ausgegeben); Demo-Bewertungen sind im UI gekennzeichnet. Keine GTINs.
- JSON wird gegen `</script>` escaped (`jsonLd()`).

---

## 2. Abgleich mit der aktuellen Google-Dokumentation

| Thema | Google (Stand Abruf 2026-12-05) | Blumora | Folge |
|---|---|---|---|
| Merchant listings | `offers` muss `Offer` sein; **„AggregateOffer is accepted for product snippets but not for merchant listings“** | `AggregateOffer` | Keine Händlereinträge (Preis/Versand/Rückgabe in Shopping-Tab & organischen Produkt-Ergebnissen) aus Markup |
| Varianten | `ProductGroup` (`productGroupID`, `variesBy`, `hasVariant`), jede Variante eigene `sku`, **per URL vorauswählbar** (z. B. `?size=small`), Seite zeigt richtigen Preis/Bild | 6 Größen pro Strauß, nur 1 URL, kein Parameter | Varianten nicht erkennbar |
| Offer | `price` > 0, `priceCurrency`; empfohlen `availability`, `itemCondition`, `url`, `shippingDetails`, `hasMerchantReturnPolicy`; Streichpreis via `priceSpecification.priceType = StrikethroughPrice` | nur Preisband | Warnungen „fehlendes Feld“ in Search Console, Sale-Preise (`compareAtPrice`, z. B. Weihnachtskränze) unsichtbar |
| Versand | Organization-Ebene `hasShippingService` → `ShippingConditions` (`shippingDestination` `DefinedRegion` mit `addressCountry`; `postalCode` **nur AU/CA/US**, `addressRegion` nur US/AU/JP); bei mehreren zutreffenden Bedingungen nimmt Google **die günstigste** | nicht vorhanden | Wiener Zonen (0 / 4,90 / 7,90 €) und NÖ-Umland (20 €) **nicht** per PLZ ausdrückbar – nur „AT, bis X €“ (`maxValue`) |
| Rückgabe | `MerchantReturnPolicy` (`applicableCountry`, `returnPolicyCategory`, ggf. `merchantReturnDays`, `returnFees`, `returnMethod`) | nicht vorhanden | AGB/Widerruf (Repo `content/pages.json`): Schnittblumen nach § 18 Abs. 1 Z 4 FAGG **kein Widerrufsrecht**; nicht verderbliche Topfpflanzen/Geschenkartikel: 14 Tage, Kunde trägt Rücksendekosten |
| Organization | `OnlineStore` empfohlen; `logo` (≥ 112 px), `sameAs`, `hasShippingService`, `hasMerchantReturnPolicy` auf Startseite oder Über-uns | ohne `logo` | Logo vorhanden: `public/images/brand/logo-mark.png` (512×494) |
| WebSite / Site name | `WebSite` mit `name`, `url` (+ `alternateName`) **auf der Domain-Startseite**; Unterverzeichnisse (`/en`) bekommen keinen eigenen Site-Name | fehlt | Site-Name-Präferenz fehlt (Rebranding bloomery → Blumora!) |
| LocalBusiness | „address = physical location of the business“; für Restaurants/physische Läden | nicht genutzt | richtig so – keine Öffnungszeiten, kein Walk-in |
| FAQ rich results | Google-Doku: „will no longer appear in Google Search starting May 7, 2026“, Doku am 2026-06-15 entfernt; FAQ fehlt in der Search Gallery | `FAQPage` auf `/faq`, `/lieferung`, Themenseiten | **Kein Rich-Result-Nutzen mehr.** Markup schadet nicht (sichtbarer Inhalt, korrekt), aber kein weiterer Aufwand – Empfehlung ONPAGE.md #10 („FAQPage auf Anlass-Seiten“) streichen |
| Breadcrumb | weiterhin unterstützt | nicht lokalisiert (siehe oben); Themenseiten ohne Start-Ebene | inkonsistente Signale in 24 Sprachversionen |
| Bewertungen | Self-serving Reviews auf `Organization`/`LocalBusiness` nicht sternberechtigt; Produkt-Reviews nur, wenn auf der Seite sichtbar; `AggregateRating` muss sichtbar sein | Startseite zeigt echte, verifizierte Shop-Bewertungen (live ~10× „Verifizierter Kauf“), kein Markup → korrekt | Auf Produktseiten nur `aggregateRating` aus statischem `product.rating` – nicht an sichtbare Reviews gekoppelt (Risiko bei späterer Pflege) |

Merchant Center (support.google.com/merchants):
- Pflicht für alle: `id` (≤ 50), `title` (≤ 150), `description` (≤ 5000), `link`, `image_link`, `availability`, `price`,
  `brand`; `identifier_exists=no` für individuell gefertigte Waren ohne GTIN/MPN („custom or one-of-a-kind goods,
  handmade goods“). `item_group_id` für Varianten (in AT optional, für Free Listings bei Varianten verlangt).
- **Österreich: Versandkosten Pflicht.** `shipping.postal_code`/Regionen nur in AU, BR, CA, FR, DE, IN, NZ, UK, US
  – **nicht AT**. Eine Liefergebietsbeschränkung auf Wien ist im Merchant Center daher nicht abbildbar; die
  Eingrenzung passiert über das Ads-Standort-Targeting.
- Versandkosten dürfen überschätzt, aber **nicht unterschätzt** werden (Unterschätzung → Warnung/Sperre).
- Bildmindestgröße 500×500 ab 2027-01-31: alle 334 Repo-Produktbilder ≥ 800 px (geprüft) – ok; Admin-Uploads prüfen.
- Taxonomie (verifiziert, taxonomy-with-ids): `2899` Arts & Entertainment > Party & Celebration > Gift Giving >
  Fresh Cut Flowers; `543558` Home & Garden > Plants > Indoor & Outdoor Plants > Potted Houseplants;
  `6267` Home & Garden > Decor > Wreaths & Garlands.

---

## 3. Umsetzung JSON-LD (P0/P1)

### 3.1 `src/lib/seo.tsx` – lokalisierte URLs
- Neue Signatur: `breadcrumbLd(items, settings, locale)` und `productLd(product, settings, opts)` mit `locale`.
  URL = `abs(localizePath(locale, path))` (`src/i18n/paths.ts`). Alle Aufrufer übergeben `(await getI18n()).locale`
  bzw. `currentLocale()`.
- Themenseiten/Über uns/Abo/Geschenksets: Start-Ebene (`m.content.homeCrumb`, existiert) voranstellen.

### 3.2 Produkt → `Product`/`ProductGroup`
Pure Funktion `productLd(product, settings, { locale, today, reviews })`:
- **1 Größe** → `Product` mit `sku: "${id}-${size.id}"`, einem `Offer`.
- **≥ 2 Größen** → `ProductGroup` (`productGroupID: product.id`, `variesBy: ["https://schema.org/size"]`,
  `url` = kanonische lokalisierte PDP, `brand`, `description`, `image`) mit `hasVariant[]`:
  `Product { name: "${name} – ${size.label}", sku: "${id}-${size.id}", size: size.label,
  image: size.image ?? primaryImage, offers: Offer }`.
- `Offer`: `price` (`toFixed(2)`), `priceCurrency: "EUR"`, `itemCondition: NewCondition`,
  `url: ${pdp}?groesse=${size.id}` (Varianten) bzw. PDP, `availability`:
  `ordersPaused()` oder `stock<=0` oder `size.stock<=0` → `OutOfStock`; sonst `InStock`.
  **Auf-Anfrage-Produkte** (`requestOnly`, 17 Stück): kein Warenkorb → `availability: MadeToOrder`, keine Varianten,
  und nicht in den Feed (statt heute `PreOrder`, das „noch nicht erschienen“ bedeutet).
- Sale (`onSale(size, today)` aus `src/lib/sale.ts`): `priceSpecification: { "@type": "UnitPriceSpecification",
  priceType: "https://schema.org/StrikethroughPrice", price: compareAtPrice, priceCurrency: "EUR" }` und, wenn
  `saleEndsOn` gesetzt, `priceValidUntil: saleEndsOn`.
- `seller: { "@id": "${siteUrl}/#organization" }`.
- `aggregateRating` **nur** aus den auf der Seite sichtbaren Bewertungen: `reviews.filter(r => !r.demo && r.verified)`
  (genau die Liste, die `ProductReviews` rendert), `ratingValue` = Mittel (1 Nachkommastelle), `reviewCount` = Anzahl;
  und nur, wenn die Seite diesen Schnitt sichtbar zeigt (heute zeigt `configurator.tsx:200` nur `product.rating`).
  `product.rating` nicht mehr ins Markup.
- ~~Versand/Rückgabe nicht pro Offer, sondern einmal organisationsweit (3.3)~~ – **geändert nach Review 2026-12-05:**
  Rückgabe „keine“ nur pro Offer der Schnittblumen-Kategorien (`NO_RETURN_CATEGORIES`), kein Versand-Markup.

### 3.3 Startseite: `OnlineStore` + `WebSite`
> **Umgesetzt abweichend (Review 2026-12-05):** keine organisationsweite `hasMerchantReturnPolicy` (Widerspruch zu
> AGB § 7 Abs. 4 bei Topfpflanzen/Geschenkartikeln) und kein `hasShippingService` (nur „ganz AT“ ausdrückbar, der Shop
> beliefert Wien + einzelne NÖ-PLZ). Beides offene Inhaberentscheidung, siehe MERCHANT-CENTER.md §3 und §4.3.
> `areaServed`: Wien als `City`, NÖ-Zone nur als Text mit PLZ-Liste. Der folgende Plan bleibt als Referenz.
- `@id: "${siteUrl}/#organization"`, `logo: "${siteUrl}/images/brand/logo-mark.png"`, bestehende Felder behalten.
- `hasMerchantReturnPolicy` (Fakten aus `content/pages.json` → `widerruf`/`agb`):
  ```json
  [{"@type":"MerchantReturnPolicy","applicableCountry":"AT",
    "returnPolicyCategory":"https://schema.org/MerchantReturnNotPermitted"}]
  ```
  Topfpflanzen (`category === "pflanzen"`) bekommen auf Offer-Ebene einen Override
  `MerchantReturnFiniteReturnWindow`, `merchantReturnDays: 14`, `returnMethod: ReturnByMail`,
  `returnFees: ReturnFeesCustomerResponsibility` – **erst nach Bestätigung durch die Inhaber** (Widerrufstext sagt
  „kann bestehen“).
- `hasShippingService`: ein `ShippingService` mit **einer** `ShippingConditions` für `addressCountry: "AT"`,
  `shippingRate: { maxValue: <max. Gebühr der aktiven Zonen im gewählten Scope>, currency: "EUR" }`,
  `transitTime.duration 0–1 DAY`. Keine drei Einzelbedingungen (Google würde die günstigste = „gratis“ nehmen).
  Werte immer aus `getDeliveryZones()` berechnen, nie hart codieren.
- `WebSite` nur auf `/` (Domain-Root): `{ "@type":"WebSite", "@id":"${siteUrl}/#website", name: "Blumora",
  alternateName: ["blumora.at"], url: siteUrl, inLanguage: "de-AT", publisher: {"@id": org} }`. Kein `SearchAction`.

### 3.4 Varianten-URL auf der PDP (Voraussetzung für Varianten-Markup und Feed)
`src/components/product/configurator.tsx`: Beim Mount `new URLSearchParams(window.location.search).get("groesse")`
lesen; gültige `SizeId` dieses Produkts → `setSizeId` + `onSizeChange` (ohne `selectVariant`-Tracking). Kein
`useSearchParams` (würde die statische Seite in eine Suspense-Grenze zwingen). Canonical bleibt ohne Parameter.
Parametername `groesse` wird schon von den Shop-Filtern verwendet (`src/lib/shop-filters.ts`). Keine Preislogik,
kein Checkout berührt.

---

## 4. Google-Merchant-Feed `/feeds/google-merchant.xml`

### 4.1 Dateien
- `src/lib/merchant-feed.ts` – **pure** Builder (`buildMerchantFeed(input): string`), testbar ohne Next/FS.
- `src/lib/merchant-feed-data.ts` (`server-only`) – lädt über `src/lib/cms-localized.ts`
  (`getProductsIn(locale)`, `getDeliveryZonesIn`, `getSettingsIn`, `getCategoriesIn`) – also nur über `cms.ts`.
- `src/app/feeds/google-merchant.xml/route.ts` – `GET`, `export const revalidate = 3600`, Header
  `Content-Type: application/xml; charset=utf-8`, `X-Robots-Tag: noindex`,
  `Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400` (Muster wie `src/app/llms.txt/route.ts`).
  Pfad endet auf `.xml` → `isUnprefixedSystemPath()` in `src/i18n/paths.ts` lässt ihn am Sprach-Proxy vorbei.
- Optional Englisch: `src/app/feeds/google-merchant-en.xml/route.ts` (gleicher Builder, `locale: "en"`, Links
  `/en/product/…`). Merchant Center akzeptiert für AT Deutsch und Englisch als Inhaltssprache – im MC prüfen.
  Andere Shop-Sprachen sind für Shopping-Anzeigen in AT nicht vorgesehen (zu verifizieren).

### 4.2 Auswahl
Nur `active && deliverable && !requestOnly && !pricePending` und `price > 0`. Pro Größe ein `<item>`.

### 4.3 Feldzuordnung
| Feld | Quelle |
|---|---|
| `g:id` | `${product.id}-${size.id}` (max. 33 Zeichen heute; Test: ≤ 50, eindeutig, stabil) |
| `g:item_group_id` | `product.id`, nur wenn ≥ 2 Größen |
| `g:title` | `${name} – ${size.label}` + bei `size.stems` „ (N Stiele)“ / EN „ (N stems)“; ≤ 150; keine Werbefloskeln |
| `g:description` | `product.description` (Fallback `shortDescription`), ≤ 5000, Markdown/HTML entfernt |
| `g:link` | `${siteUrl}${localizePath(locale, routes.product(slug))}` + `?groesse=${size.id}` bei Varianten |
| `g:image_link` | `abs(size.image ?? primaryImage(product).src)` |
| `g:additional_image_link` | übrige `product.images` + `size.detailImage`, max. 10, ohne Duplikat |
| `g:price` | `onSale ? compareAtPrice : price` als `48.90 EUR` |
| `g:sale_price` / `g:sale_price_effective_date` | bei `onSale(size, today)`: `price`; Datum `${today}T00:00+01:00/${saleEndsOn}T23:59+01:00` (Zeitzone aus `settings.timezone`, Sommerzeit beachten) |
| `g:availability` | `ordersPaused()` / Lager ≤ 0 → `out_of_stock`, sonst `in_stock` |
| `g:brand` | `settings.brand.name` („Blumora“) |
| `g:condition` | `new` |
| `g:identifier_exists` | `no` (keine GTIN/MPN – handgebundene Ware; keine GTINs erfinden) |
| `g:size` | `size.label` |
| `g:google_product_category` | `2899` Sträuße/Boxen/Trauergestecke; `543558` Kategorie `pflanzen`; `6267` Kategorie `advent` (Kränze) |
| `g:product_type` | lokalisierter Kategoriename, z. B. „Blumen > Rosen“ |
| `g:shipping` | ein Eintrag: `<g:country>AT</g:country><g:service>Lieferung</g:service><g:price>X EUR</g:price>` + `min_handling_time 0`, `max_handling_time` = max `leadDays`, `min/max_transit_time 0`; X siehe 4.4 |
| `g:custom_label_0` | `bestseller` / `saisonal` / `trauer` (für Ads-Gebotsgruppen) |

### 4.4 Versandkosten – Inhaberentscheidung nötig
In AT kein PLZ-/Regionsversand möglich. Aktive Zonen: Wien 0 / 4,90 / 7,90 €, Umland NÖ 20 € (Mindestbestellwert 39 €,
nur Di/Do/Sa; live auf `/lieferung`). Unterschätzen ist ein Richtlinienverstoß, Überschätzen erlaubt.
- **Option A (empfohlen, wenn Shopping nur auf Wien zielt):** `7.90 EUR` (= höchste Wiener Gebühr), Ads-Standort =
  Wien. Restrisiko: Bestellung an NÖ-Adresse kostet 20 €.
- **Option B (risikofrei):** `20.00 EUR` (= Höchstwert aller aktiven Zonen) – schlechtere Klickrate.
Umsetzung: Env `MERCHANT_FEED_SHIPPING_REGIONS` (Komma-Liste von `zone.region`, Default leer = **alle aktiven
Zonen**, also Option B); der Wert wird immer als Maximum der aktiven Zonen dieser Regionen berechnet. Option A nur
explizit mit `Wien`. Kein `hasShippingService` im JSON-LD (Stand 2026-12-05, siehe MERCHANT-CENTER.md §3).
In `.env.example` und `docs/seo/MERCHANT-CENTER.md` dokumentiert.

### 4.5 Beispiel-Item
```xml
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
  <title>Blumora</title><link>https://blumora.at</link><description>Blumora Produktfeed</description>
  <item>
    <g:id>p-red-rose-bouquet-m</g:id>
    <g:item_group_id>p-red-rose-bouquet</g:item_group_id>
    <g:title>Red Rose Bouquet – Mittel (15 Stiele)</g:title>
    <g:description>…</g:description>
    <g:link>https://blumora.at/produkt/red-rose-bouquet?groesse=m</g:link>
    <g:image_link>https://blumora.at/images/products/sortiment/red-rose-bouquet-size-m.jpg</g:image_link>
    <g:price>65.90 EUR</g:price>
    <g:availability>in_stock</g:availability>
    <g:brand>Blumora</g:brand>
    <g:condition>new</g:condition>
    <g:identifier_exists>no</g:identifier_exists>
    <g:size>Mittel</g:size>
    <g:google_product_category>2899</g:google_product_category>
    <g:shipping><g:country>AT</g:country><g:service>Lieferung</g:service><g:price>7.90 EUR</g:price>
      <g:min_handling_time>0</g:min_handling_time><g:max_handling_time>1</g:max_handling_time>
      <g:min_transit_time>0</g:min_transit_time><g:max_transit_time>0</g:max_transit_time></g:shipping>
  </item>
</channel></rss>
```
(Preise/Größen aus `content/products.json` im Repo; live können sie abweichen – der Feed liest immer die DB.)
XML-Escaping (`&`, `<`, `>`, `"`, `'`) für alle Texte; keine CDATA nötig.

### 4.6 Tests
`tests/unit/merchant-feed.test.ts` (Fixtures aus `tests/unit/fixtures.ts`, Strings/Regex, kein XML-Parser nötig):
1. nur aktive, lieferbare, bepreiste, nicht `requestOnly` Produkte; inaktive/`pricePending`/`requestOnly` fehlen.
2. Ein `<item>` pro Größe; `g:id` eindeutig, ≤ 50, `${id}-${size}`; `item_group_id` nur bei ≥ 2 Größen.
3. Preisformat `65.90 EUR`; Sale: `price` = compareAt, `sale_price` = Preis, Datum korrekt; abgelaufene Sale → kein `sale_price`.
4. `ordersPaused` (`vi.stubEnv("NEXT_PUBLIC_ORDERS_PAUSED","true")`) → alle `out_of_stock`; `size.stock = 0` → `out_of_stock`.
5. `identifier_exists=no`, `brand=Blumora`, `condition=new`, keine `g:gtin`.
6. Versand = Max. der aktiven Zonen der gewählten Regionen (Default alle aktiven Zonen → 20.00; explizit `Wien` → 7.90); inaktive Zonen ignoriert.
7. Links/Bilder absolut; Variante mit `?groesse=`; `size.image` bevorzugt.
8. Escaping: Produktname mit `&` → `&amp;`.
9. `locale: "en"` → englischer Titel, Link `/en/product/…`.
10. Taxonomie-Mapping (`pflanzen` → 543558, `advent` → 6267, sonst 2899).

`tests/unit/seo.test.ts` (neu):
1. Ein-Größen-Produkt → `Product` + `Offer` (kein `AggregateOffer`), `itemCondition`, `price` String.
2. Mehrgrößen → `ProductGroup`, `hasVariant.length === sizes.length`, `productGroupID`, `variesBy`, Offer-URL mit `?groesse=`.
3. `locale: "en"` → Offer- und Breadcrumb-URLs `/en/product/…`, `/en/flowers/rosen`.
4. `pricePending` → keine `offers`; `requestOnly` → `MadeToOrder`.
5. Sale → `StrikethroughPrice` mit compareAt.
6. Demo- oder unverifizierte Reviews → kein `aggregateRating`; echte → Mittelwert/Anzahl korrekt.
7. `organizationLd` ohne Adresse bei Platzhalter `[…]`, mit `logo`, `@id`; ohne `hasShippingService` und ohne organisationsweite `hasMerchantReturnPolicy`; Rückgabe „keine“ nur an Offers der Schnittblumen-Kategorien.

E2E (später, `tests/e2e/product.spec.ts`): `/produkt/<slug>?groesse=xl` zeigt XL-Preis und XL-Bild ausgewählt;
JSON-LD-Script parsebar. Nach Deploy: Rich Results Test + Search Console „Händlereinträge“/„Produkt-Snippets“.

---

## 5. Externe Aktionen (nicht im Repo)
1. Merchant Center: Konto für blumora.at, Domain verifizieren/beanspruchen, Feed per URL-Abruf (täglich)
   anlegen (DE; optional EN, Zielland AT, Währung EUR).
2. Rückgabe-Richtlinie im MC: Schnittblumen „keine Rückgabe“ (FAGG § 18 Abs. 1 Z 4); Topfpflanzen 14 Tage – Inhaber bestätigen.
3. Versandoption A oder B (4.4) festlegen; MC-Kontoversand darf dem Feed nicht widersprechen.
4. Free Listings aktivieren; Google-Ads-Konto verknüpfen; Shopping/PMax nur mit Standort Wien (Inhaberentscheidung).
5. Hypothese (zu verifizieren): Shopping-Anzeigen werden nur Nutzer:innen im Zielland AT gezeigt; ausländische
   Besteller (≈ 43 % Umsatz aus nicht-deutschen Shopversionen) erreicht man eher über Search-Kampagnen.
6. Search Console nach Deploy: Berichte „Händlereinträge“, „Produkt-Snippets“, „Navigationspfade“ beobachten.

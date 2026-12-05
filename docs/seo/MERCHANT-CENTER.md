# Google Merchant Center – Feed und Einrichtung

Stand: 2026-12-05. Analyse und Feldbegründungen: `docs/seo/STRUCTURED-DATA-MERCHANT.md`.

## 1. Was im Repo umgesetzt ist

| Teil | Datei | Kurz |
|---|---|---|
| Feed Deutsch | `src/app/feeds/google-merchant.xml/route.ts` → `https://blumora.at/feeds/google-merchant.xml` | RSS 2.0 mit `g:`-Namespace, stündlich neu aus der DB (`revalidate 3600`), `X-Robots-Tag: noindex` |
| Feed Englisch (optional) | `src/app/feeds/google-merchant-en.xml/route.ts` → `/feeds/google-merchant-en.xml` | gleiche Artikel, englische Texte, Links `/en/product/…`; 404, solange Englisch nicht live ist |
| Builder (rein, getestet) | `src/lib/merchant-feed.ts` | `buildMerchantFeed()` – keine Next-/FS-Abhängigkeit |
| Daten | `src/lib/merchant-feed-data.ts` | lädt nur über `cms-localized.ts` → `cms.ts` (JSON oder Postgres) |
| Versandpreis | `src/lib/merchant-shipping.ts` | ein AT-Preis aus den aktiven Lieferzonen (siehe 3) – derselbe Wert steht im JSON-LD der Startseite |
| Varianten-URL | `src/lib/product-variant.ts`, `src/hooks/use-size-from-url.ts` | `/produkt/<slug>?groesse=<id>` wählt die Größe vor (Bild, Preis, Verfügbarkeit); Canonical bleibt ohne Parameter |
| JSON-LD | `src/lib/seo.tsx` | `ProductGroup`/`Product` mit `Offer` je Größe (Rückgabe „keine“ nur bei Schnittblumen-Kategorien), `OnlineStore` mit `@id`, `logo`, `areaServed` (Wien + PLZ der NÖ-Zone); **kein** Versand-Markup; `WebSite` auf `/` |
| Tests | `tests/unit/merchant-feed.test.ts`, `tests/unit/seo.test.ts`, E2E `tests/e2e/product.spec.ts` | |

Keine Content-Migration nötig: alles wird aus vorhandenen Daten (Produkte, Zonen, Kategorien, Settings) abgeleitet.
Preise, Sale-Preise und Lagerstand ändern sich im Feed automatisch mit dem Admin (spätestens nach einer Stunde).

### Welche Produkte im Feed stehen
`active && deliverable && !requestOnly && !pricePending` und Preis > 0 – **ein `<item>` pro Größe**.
Nicht im Feed: „Auf Anfrage“-Sträuße (kein Warenkorb, Angebot per Mail) und Produkte mit „Preis folgt“.

### Feldzuordnung (Kurzfassung)
- `g:id` = `<produkt-id>-<größe>` (stabil, ≤ 50 Zeichen) · `g:item_group_id` = Produkt-ID, nur bei ≥ 2 Größen
- `g:title` = Name – Größe (+ „(N Stiele)“/„(N stems)“, wenn hinterlegt) · `g:description` = Produktbeschreibung ohne Markup
- `g:link` = Produktseite der Feed-Sprache, bei Varianten mit `?groesse=` · `g:image_link` = Größenbild, sonst Hauptbild
- `g:price` / `g:sale_price` / `g:sale_price_effective_date` aus `compareAtPrice`/`saleEndsOn` (Wiener Zeitzone, Sommerzeit berücksichtigt)
- `g:availability` = `out_of_stock` bei `NEXT_PUBLIC_ORDERS_PAUSED=true`, Produkt- oder Größenlager ≤ 0, sonst `in_stock`
- `g:brand` = Markenname aus den Settings · `g:condition` = `new` · `g:identifier_exists` = `no` (handgebundene Ware, **keine GTINs**)
- `g:google_product_category`: `2899` Schnittblumen (Standard), `543558` Kategorie `pflanzen`, `6267` Kategorie `advent`
- `g:product_type` = Kategoriename · `g:custom_label_0` = `trauer` / `bestseller` / `saisonal` (für Gebotsgruppen in Ads)

## 2. Umgebungsvariable

| Variable | Default | Wirkung |
|---|---|---|
| `MERCHANT_FEED_SHIPPING_REGIONS` | leer = **alle aktiven Zonen** | Komma-Liste von `DeliveryZone.region`. Der Feed nennt den **höchsten** Zonenpreis dieser Regionen. Unbekannte Region → alle aktiven Zonen (nie zu niedrig). Das JSON-LD enthält keinen Versand. |

Ohne die Variable funktioniert alles (Default: alle aktiven Zonen, derzeit 20 €). Dokumentiert auch in `.env.example`.
Nach einer Änderung bei Netlify: neu deployen bzw. bis zu einer Stunde Cache abwarten.

## 3. Versandkosten – Entscheidung der Inhaber nötig

Das Merchant Center erlaubt in **Österreich keinen Versand nach Postleitzahl oder Region**, verlangt aber
Versandkosten. Eine Beschränkung auf Wien ist im Feed nicht abbildbar. Unterschätzen ist ein Richtlinienverstoß
(Warnung bis Sperre), Überschätzen ist erlaubt.

Aktive Zonen im Repo (live prüfen unter `/lieferung`): Wien 0 / 4,90 / 7,90 €, Umland NÖ 20 € (Mindestbestellwert 39 €).

- **Option B – Default, risikofrei:** `MERCHANT_FEED_SHIPPING_REGIONS` leer (oder `Wien,Niederösterreich`) →
  **20,00 €** (höchste Gebühr aller aktiven Zonen). Schlechtere Klickrate.
- **Option A – nur auf ausdrückliche Entscheidung der Inhaber:** `MERCHANT_FEED_SHIPPING_REGIONS=Wien` → **7,90 €**
  (höchste Wiener Gebühr). Shopping/PMax nur mit Standort-Targeting Wien. Restrisiko: Bestellung an eine NÖ-Adresse
  kostet 20 €; kostenlose Produkteinträge lassen sich nicht per Standort begrenzen.

**JSON-LD:** Das organische Markup (`organizationLd`) enthält **kein** `hasShippingService`. Für Österreich kennen
strukturierte Daten nur „ganz AT“, der Shop beliefert aber nur Wien und einzelne PLZ-Bereiche in NÖ (Di/Do/Sa,
Mindestbestellwert 39 €). Erst nach einer Inhaberentscheidung ergänzen. `areaServed` nennt Wien als Stadt und die
NÖ-Zone nur mit Namen und PLZ-Liste, nie das ganze Bundesland.

Die im Merchant Center angelegten Kontoversandeinstellungen dürfen dem Feed nicht widersprechen
(entweder keine Kontoversandregel anlegen oder dieselbe Zahl verwenden).

## 4. Einrichtung (extern, durch die Inhaber)

1. **Konto:** Merchant Center für `blumora.at` anlegen, Unternehmensangaben (nur echte Daten), Website
   verifizieren und beanspruchen (Search-Console-Verifizierung genügt meist).
2. **Datenquelle:** „Produktquelle hinzufügen“ → „Datei von URL abrufen“ (geplanter Abruf, täglich) →
   `https://blumora.at/feeds/google-merchant.xml`, Land **Österreich**, Sprache **Deutsch**, Währung **EUR**.
   Optional zweite Quelle `https://blumora.at/feeds/google-merchant-en.xml` mit Sprache **Englisch** – vorher
   im Merchant Center prüfen, ob Englisch für das Zielland AT angeboten wird (nicht verifiziert).
3. **Rückgabe-Richtlinie (AT):** Schnittblumen/Sträuße „keine Rückgabe“ (§ 18 Abs. 1 Z 4 FAGG, steht in AGB und
   Widerrufsbelehrung). **Offen:** Topfpflanzen (Kategorie `pflanzen`) – die Widerrufsbelehrung sagt, ein
   14-tägiges Widerrufsrecht „kann bestehen“ (AGB § 7 Abs. 4, ebenso Geschenkartikel). **Offen (Inhaber):** Inhaber
   bitte festlegen. Bis dahin gibt das JSON-LD **keine** organisationsweite Rückgabe-Richtlinie aus. „Keine Rückgabe“
   (`MerchantReturnNotPermitted`, AT) steht nur an den Offers der Schnittblumen-Kategorien (`NO_RETURN_CATEGORIES`
   in `src/lib/seo.tsx`: rosen, bunt, pastell, elegant-weiss, saisonal, premium, blumenboxen, trauer). `pflanzen`,
   `advent` (Tannengrün mit Kerzen) und `auf-bestellung` tragen kein Rückgabe-Markup. Im Merchant Center die
   Rückgabe-Richtlinie erst nach der Entscheidung anlegen.
4. **Versand:** Default ist Option B (20 €). Option A nur bewusst wählen (`MERCHANT_FEED_SHIPPING_REGIONS=Wien`).
5. **Free Listings** (kostenlose Produkteinträge) aktivieren; Google-Ads-Konto verknüpfen. Shopping/PMax nur
   mit Standort Wien (Inhaberentscheidung, Budget).
6. **Kontrolle nach dem ersten Abruf:** Diagnose-Tab (abgelehnte Artikel, Preis-/Verfügbarkeitsabweichungen
   zwischen Feed und Landingpage), dazu Search Console → „Händlereinträge“, „Produkt-Snippets“,
   „Navigationspfade“. Stichprobe mit dem Rich-Results-Test für eine Produktseite mit `?groesse=`.

Hypothese (nicht verifiziert): Shopping-Anzeigen erreichen nur Nutzer:innen im Zielland AT; Besteller aus dem
Ausland (rund 43 % des bisherigen Umsatzes kamen über nicht-deutsche Shopversionen) eher über Search-Kampagnen.

## 5. Bewusst nicht umgesetzt / offen

- **Rückgabe-Override für Topfpflanzen** (`MerchantReturnFiniteReturnWindow`, 14 Tage, Rücksendung per Post,
  Kosten trägt der Kunde) – erst nach Bestätigung durch die Inhaber, dann als Offer-Override in `productLd`
  für Kategorie `pflanzen`.
- Kein `LocalBusiness`/`Florist` (kein Ladengeschäft, keine Öffnungszeiten). Keine Bewertungen an der
  Organisation (self-serving). `aggregateRating` am Produkt nur aus echten, verifizierten Bewertungen, die die
  Seite auch als Durchschnitt zeigt.
- Keine weiteren FAQPage-Ausbauten: Google zeigt FAQ-Rich-Results seit 2026-05-07 nicht mehr.
- Feeds in weiteren Shopsprachen: für Shopping-Anzeigen in AT nicht vorgesehen.

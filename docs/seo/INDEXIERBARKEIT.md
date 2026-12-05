# Indexierbarkeit – Qualitätsprüfung für Themen-, Kategorie- und Anlassseiten

Stand 2026-12-05. Code: `src/lib/seo/indexability.ts` (rein), `src/lib/seo/indexability-server.ts` (lädt über `cms.ts`), Tests: `tests/unit/indexability.test.ts`, `tests/unit/sitemap.test.ts`.

Ziel ist nicht eine möglichst große Zahl indexierter URLs, sondern dass Google die Seiten mit echtem Sortiment und eigenem Inhalt findet. Eine Regel, drei Stellen:

1. **Robots-Meta** – `generateMetadata` von `/[slug]` (Themenseiten aller Sprachen), `/blumen/[category]`, `/anlaesse/[slug]`: fällt die Seite durch → `noindex, follow`.
2. **Sitemap** – `src/lib/sitemap-entries.ts` nimmt Themenseiten, Kategorien und Anlässe nur auf, wenn sie bestehen (gleiches Urteil wie die Robots-Meta).
3. **Tests** – Regeln auf Testdaten, Scan aller `content/landing-pages*.json`, Ratchet der weichen Kriterien.

Zusätzlich verlinkt die Startseite nur Themenseiten, die bestehen.

Die URL bleibt immer erreichbar und verlinkt. Sobald die Daten wieder passen (z. B. mehr Produkte im Anlass), wird die Seite automatisch wieder indexierbar und kommt zurück in die Sitemap – kein Eingriff, keine Weiterleitung.

## Harte Kriterien (→ noindex, nicht in der Sitemap)

| Code | Regel |
|---|---|
| `few-products` | weniger als `MIN_PRODUCTS` = 4 bestellbare Produkte angezeigt (aktiv, Preis fix, nicht ausverkauft) |
| `placeholder` | Abschnitt mit `placeholder: true` oder `[…]` im Text |
| `locale-not-live` | Sprache nicht freigeschaltet |
| `untranslated` | Titel, Überschrift, Einleitung oder SEO-Felder leer; nicht-deutsche Seite mit mehr als 3 % eindeutig deutscher Wörter |
| `duplicate` | gleiche Produkte UND Text-Überlappung (4-Wort-Folgen) ≥ 50 % mit einer früheren Seite derselben Sprache – die spätere fällt durch |

Kategorien und Anlässe prüft nur `few-products` (ungefilterte Liste wie im Shop).

Stand der Repo-Daten: keine Themenseite fällt durch. Bei Kategorien/Anlässen fallen `saisonal`, `blumenboxen` (je 2 Produkte), `bestseller`, `neu` (0), Anlass `geburt` (2) und `hochzeit` (3) durch – in allen 25 Sprachen, also bis zu 100 dünne URLs weniger in der Sitemap. Abhilfe ist mehr Sortiment bzw. ehrliches Taggen bestehender Sträuße im Admin (Anlass „Hochzeit“/„Geburt“), nicht ein Abschalten der Regel.

## Weiche Kriterien (bleiben indexierbar, Ratchet im Test)

| Code | Regel |
|---|---|
| `below-target` | weniger als `TARGET_PRODUCTS` = 6 Produkte |
| `thin-text` | weniger als `MIN_UNIQUE_WORDS` = 250 Wörter eigener Text (Überschrift, Einleitung, Abschnitte; FAQ zählt nicht) |
| `same-products` | Produkt-Überlappung (Jaccard) ≥ 0,75 mit einer früheren Seite derselben Sprache |
| `listing-overlap` | Filter = genau ein Anlass oder genau eine Kategorie ohne weitere Einschränkung (deckt sich mit `/anlaesse/x` bzw. `/blumen/x`; primäre URL laut `KEYWORD-MAPPING.md`) – bzw. Anlass und Kategorie mit identischer Produktliste (z. B. Trauer) |

`tests/unit/fixtures/seo-soft-baseline.json` listet den heutigen Stand (`sprache/slug/code`). Der Test schlägt fehl, wenn ein neuer Eintrag dazukommt (neue Seiten müssen alle weichen Kriterien erfüllen) und wenn ein Eintrag inzwischen behoben ist (dann aus der Baseline löschen). Die Liste kann nur schrumpfen. Größter Posten ist `thin-text` (fast alle Themenseiten haben 100–230 Wörter).

## Produktauswahl der Themenseiten

`src/lib/landing-products.ts` ist die einzige Auswahlfunktion (Seite, Gate, Tests). Neue Filterfelder, auch im Admin unter „Produktauswahl“: `pin` (Produkte zuerst), `sort`, `diversify` (höchstens n je Kategorie, Rest danach), `maxPrice`.

Migration `2026-12-05-seo-landing-filters` (`src/lib/landing-filter-updates.ts`, ändert nur Filter, die noch dem alten Repo-Wert entsprechen):
- Versand-Übersicht jeder Sprache: `diversify: 2`; Same-Day-Seiten: günstigste zuerst, `diversify: 2`; „Aus dem Ausland“-Seiten: `diversify: 1`; DE Wochenende: `diversify: 1`; EN Hotel: Weiß/Creme, `diversify: 1` – vorher zeigten diese Seiten dieselben acht Rosensträuße.
- Hochzeit (14 Sprachen, 3 Produkte): Anlässe Hochzeit + Jahrestag, Farben Weiß/Creme (Filter der ukrainischen Seite). Geburt (bks, fr, 2 Produkte): Geburt + Einfach so, Kategorie Pastell (Filter der ar/ru/ce-Seiten).
- „Blumen zu Weihnachten“: Weihnachts- und Adventskränze zuerst (`pin`).

Offen in der Baseline (`same-products`), weil eine Änderung eine Text- oder Inhaber-Entscheidung braucht: u. a. DE `blumen-fuer-die-freundin` = `rosen-liefern`, `vatertag-blumen`/`blumen-fuer-die-beste-freundin` = `ostern-blumen`, `blumen-fuer-maenner`/`blumen-ins-buero-liefern` = `weihnachtsfeier-blumen`, Valentinstag = Rosen in mehreren Sprachen.

## Neue Seiten (Welle 2) und was bewusst nicht gebaut wird

Neu, begründet durch Inhaber-Stärken (Krankenhäuser, Hotels/Restaurants), Migration `2026-12-05-seo-landing-wave2`, Quelle `src/lib/landing-pages-wave2.ts`:
- `/blumen-ins-krankenhaus-liefern-wien`, `/en/hospital-flower-delivery-vienna` – keine erfundenen Krankenhausregeln („vorher auf der Station nachfragen“), keine Topfpflanzen im Filter.
- `/blumen-ins-hotel-liefern-wien` – Hotel und Restaurant, Zustellung an die Rezeption laut FAQ `f-business`.

Alle drei erfüllen alle harten und weichen Kriterien (Test).

Nicht gebaut (Doorway-Risiko oder zu wenig Sortiment): 23 Bezirksseiten, Farb-, Größen- und Budgetseiten (40–60 €: 16, 60–90 €: 8 Produkte), Tulpen-/Sonnenblumenseiten (je 1 Produkt), eigene EN-Seiten für Express/Sonntag/Abend. Erst bei belegter Nachfrage (Search Console, Ads-Suchbegriffe) neu prüfen – eine neue Seite muss das Gate ohne Baseline-Eintrag bestehen.

## Offene externe Aktionen

- Search Console: Beispiel-URLs „Gefunden – zurzeit nicht indexiert“ exportieren und nach Typ/Sprache mit dem Gate vergleichen (Schwellen bestätigen oder anpassen).
- Admin: bestehende Sträuße ehrlich zusätzlich mit Anlass „Hochzeit“ bzw. „Geburt“ taggen, wo es passt; echte Bestseller markieren (`bestseller`), damit Sortierung „Bestseller“ aussagekräftig wird.
- Ablauf der Übergabe im Krankenhaus (Empfang oder Station) mit dem Kurier klären; die Seiten sagen dazu bewusst nur „hängt von den Regeln des Hauses ab“.

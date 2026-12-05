# Der SEO-Wachstumskreislauf (8 Schritte)

Ein wiederholbarer Ablauf, mit dem die Inhaber Woche für Woche entscheiden, was als Nächstes die meisten
**profitablen organischen Bestellungen** bringt – und danach prüfen, ob es gewirkt hat. Das Werkzeug dafür ist
das SEO-Modul im Admin (**Admin → SEO & KI**, `/admin/seo`, Bedienung in [SEO-DASHBOARD.md](../SEO-DASHBOARD.md)).

Das Modul **ändert selbst nichts** an der Live-Seite. Es misst, priorisiert und erinnert; die Änderung macht ein
Mensch im passenden Admin-Editor (oder, bei Code, ein Entwickler).

```
 1 Daten holen → 2 Priorisieren → 3 Zielseite klären → 4 Umsetzen
       ↑                                                     ↓
 8 Lernen & übertragen ← 7 Wirkung messen ← 6 Signal senden ← 5 Qualität prüfen
```

**Rhythmus:** wöchentlich eine Runde (ca. 1–2 Stunden), monatlich ein Rückblick mit dem
[WACHSTUMSPLAN-30-60-90.md](./WACHSTUMSPLAN-30-60-90.md).

---

## Schritt 1 – Daten holen

**Was:** Aktuelle Suchdaten und Bestellungen zusammenbringen.

**Im Modul:**
- **API-Modus** (wenn `GSC_SERVICE_ACCOUNT_JSON` und `GSC_SITE_URL` gesetzt sind): Der Cron `cron-seo-sync`
  holt täglich Tagessummen, Suchanfrage × Seite, Land × Seite und den Sitemap-Status. Tab **Daten** zeigt den
  Sync-Status; „Jetzt synchronisieren“ startet ihn sofort.
- **CSV-Modus** (ohne API): Search Console → Leistung → Exportieren, im Tab **Daten** hochladen. Für
  Kannibalisierung zusätzlich je wichtiger Seite die Suchanfragen mit Filter „Seite = …“ exportieren.
- **Bestellungen** kommen automatisch: bezahlt, ohne Testzahlungen, mit Kanal und Einstiegsseite.
- Stichtagswerte (Indexierung, Positionen) im Tab **Indexierung** erfassen.

**Ergebnis:** ein frischer Datenstand. Prüfen: Google-Ads-Warnung im Tab **Umsatz** (Auto-Tagging).

## Schritt 2 – Priorisieren

**Was:** Entscheiden, welche Aufgabe den größten erwarteten Zusatz-Rohertrag pro Aufwand bringt.

**Im Modul:**
- Tab **Aufgaben** (Standard): eine Aufgabe je (Aktion, Seite) mit **Score 0–100**. Der Score verbindet
  zusätzliche Klicks bis zur erwarteten Klickrate der Position, den Wert pro Klick aus dem organischen Rohertrag
  und den Aufwand (Formel: SEO-DASHBOARD.md §5). Er ist eine Rangfolge, keine Umsatzprognose.
- Tab **Quick Wins**: Suchanfragen auf Position 8–30 mit genügend Impressionen.
- Aktionen werden in fester Reihenfolge vorgeschlagen: Indexierbarkeit → Kannibalisierung → Sprachversion →
  fehlende Zielseite (nur mit Doorway-Hinweis) → Snippet → Inhalt & interne Links → beobachten.
- **Verlust-Schutz:** Eine Seite mit organischem Umsatz, die Klicks verliert, bekommt automatisch eine Aufgabe.

**Ergebnis:** 1–3 Aufgaben für diese Woche, Status „in Arbeit“.

## Schritt 3 – Zielseite klären

**Was:** Für jede Suchanfrage genau **eine** Blumora-URL. Bevor etwas geändert wird, muss klar sein, welche Seite
gewinnen soll.

**Im Modul:**
- Tab **Suchanfragen**: Ziel-URL (aus [KEYWORD-MAPPING.md](./KEYWORD-MAPPING.md)) neben der tatsächlich
  rankenden URL.
- Tab **Kannibalisierung**: Suchanfragen, für die zwei eigene URLs Impressionen bekommen; im API-Modus mit Spalte
  **„Tageswechsel“** – viele Wechsel heißt, Google ist unentschieden und eine primäre URL muss gestärkt werden.
  Sprachvarianten derselben Seite erscheinen als „hreflang prüfen“.
- Tab **Länder**: Land × Sprachversion – z. B. Besucher aus einem Land landen auf DE-Seiten, obwohl es ihre
  Sprachversion gibt.

**Ergebnis:** Ziel-URL je Aufgabe festgelegt; bei Bedarf KEYWORD-MAPPING.md aktualisieren.

## Schritt 4 – Umsetzen

**Was:** Die Änderung an der Ziel-URL vornehmen.

**Im Modul:** Jede Aufgabe verlinkt in den passenden **Admin-Editor** (Themenseite, Produkt, Kategorie, Anlass,
Einstellungen) und auf das zugehörige Kapitel in `docs/seo`. Typische Änderungen:
- Title/Description schärfen (Keyword vorn, ≤ 60 bzw. ≤ 160 Zeichen, Express nur mit „je nach Verfügbarkeit“).
- Fehlenden Abschnitt mit belegten Fakten ergänzen; nichts erfinden, offene Fakten als `[…]` lassen.
- Produktfilter der Themenseite anpassen (`pin`, `sort`, `diversify`, `maxPrice`).
- Bei Code-Änderungen: Content-Migration statt direkter JSON-Änderung, damit Produktion sie bekommt.

**Ergebnis:** Änderung gespeichert.

## Schritt 5 – Qualität prüfen

**Was:** Sicherstellen, dass die Änderung keine dünne, doppelte oder widersprüchliche Seite erzeugt.

**Automatisch:**
- Das **Indexierbarkeits-Gate** ([INDEXIERBARKEIT.md](./INDEXIERBARKEIT.md)) entscheidet bei jedem Aufruf neu:
  zu wenige bestellbare Produkte, Platzhalter, unübersetzter Text oder Duplikat → `noindex,follow` und raus
  aus der Sitemap. Startseiten- und Kontextlinks nehmen nur Seiten, die das Gate bestehen.
- Tab **KI & GEO**: GEO-Report prüft Fakten über alle Sprachen (z. B. Liefertage, Zahlarten, alte Markennamen).
- Bei Code-Änderungen: `npx tsc --noEmit && npx eslint . --max-warnings=0 && npm run test:unit && npx next build`
  und `npx playwright test` (SEO-Regressionstests, siehe [TESTBERICHT.md](./TESTBERICHT.md)).

**Ergebnis:** Seite ist indexierbar, Fakten stimmen überall überein.

## Schritt 6 – Signal senden

**Was:** Google und Bing wissen lassen, dass sich etwas geändert hat.

**Automatisch:**
- Sitemaps werden stündlich neu gebaut (`/sitemap.xml` → `/sitemaps/{sprache}-{typ}.xml`).
- **IndexNow** meldet gespeicherte Produkte, deutsche Themenseiten, FAQ und Liefergebiete in allen Sprachen an
  Bing (wenn `INDEXNOW_KEY` gesetzt ist).
- Der Merchant-Feed aktualisiert Preise und Verfügbarkeit stündlich.
- Interne Links (Startseite, `/lieferung`, Anlass-, Kategorie-, Produktseiten) passen sich automatisch an.

**Von Hand:** Bei wichtigen Seiten in Search Console „Indexierung beantragen“.

## Schritt 7 – Wirkung messen

**Was:** Nach angemessener Zeit prüfen, ob es gewirkt hat – nicht nach Gefühl.

**Im Modul:** Wird eine Aufgabe auf **„erledigt“** gesetzt, speichert das Modul eine **Baseline** (Klicks,
Impressionen, Position, Bestellungen der Seite). **Nach 28 Tagen** erscheint der Vorher/Nachher-Vergleich in der
Aufgabe. Dazu:
- Tab **Seiten**: Klicks, Position, organische Bestellungen, Umsatz pro Google-Klick je Einstiegsseite.
- Tab **Umsatz**: organischer Umsatz und Rohertrag gegen den Vorzeitraum.

Die Diagnose folgt dem Trichter: **Indexiert?** → **Rankt?** → **Wird geklickt?** → **Wird bestellt?** Nur die
Stufe bearbeiten, an der es hängt.

## Schritt 8 – Lernen und übertragen

**Was:** Was gewirkt hat, auf andere Seiten und Sprachen übertragen; was nicht gewirkt hat, verwerfen.

**Im Modul:**
- Tab **Daten → CTR-Kurve**: Die angenommene Klickrate je Position wird mit den eigenen Daten nachgeschärft;
  dadurch werden die Scores der nächsten Runde genauer.
- Aufgaben mit Status **„verworfen“** (mit Notiz) kommen erst wieder, wenn ihr Score um 20 Punkte steigt.
- Tab **Länder**: Sprachen mit Bestellungen, aber ohne organische Impressionen sind Kandidaten für die nächste
  Übertragung (z. B. ein erfolgreicher EN-Abschnitt in TR oder RU – immer muttersprachlich geprüft).

**Ergebnis:** Erkenntnis in [ROADMAP.md](./ROADMAP.md) oder KEYWORD-MAPPING.md festhalten, zurück zu Schritt 1.

---

## Was das Modul bewusst nicht tut

- Es schätzt keine Suchvolumen und gibt keinen Score als Umsatzversprechen aus.
- Es ändert keine Inhalte, Sitemaps oder Search-Console-Einstellungen.
- Es zählt Markensuchen (blumora, bloomery) nie als Chance.
- Umami-Filter je Einstiegsseite und ein eigener Kanal „andere Suchmaschine“ in der Shop-Analytics fehlen noch
  (SEO-DASHBOARD.md §11); das Modul zählt DuckDuckGo, Ecosia & Co. aber in seiner eigenen Auswertung als organisch.

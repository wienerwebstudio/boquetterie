# Wettbewerbsanalyse Blumenlieferung Wien (Stand 2026-12-05)

## Methode und Grenzen

- Quellen: öffentliche Sitemaps (`/sitemap.xml`) und einzelne Seiten der Wettbewerber, gelesen am
  2026-12-04/05 (nur lesende Abrufe, wenige Seiten). Dazu Web-Suchen zu den Kernanfragen.
- **Die Web-Suche läuft über einen US-Suchindex, nicht über google.at.** Welche Anbieter in den
  Ergebnissen auftauchen, ist ein Hinweis, **keine** Ranking-Messung für Österreich. Für echte
  Positionen: Search Console (eigene Seiten) bzw. ein Rank-Tracker mit Standort Wien.
- Angaben der Wettbewerber (Bestellschluss, Gebühren, Express) sind **deren Selbstangaben** und teils
  widersprüchlich (MO Blumen nennt je nach Seite 11:00, 12:00 oder 14:00 Uhr). Sie dienen nur dem
  Themen-Vergleich. **Auf blumora.at werden keine Wettbewerber genannt oder verglichen.**
- Keine Suchvolumen – wir haben keine Volumendaten.
- **Euroflorist (euroflorist.at)** blockiert automatisierte Abrufe (HTTP 403 für Startseite und
  Sitemap). Inhalte konnten nicht geprüft werden; in den Such-Ergebnissen erschien keine
  Wien-spezifische Euroflorist-Seite. Bekannt aus Testberichten (netzwelt.de, trusted.de): internationales
  Netzwerk, Versand werktags bis 14:00 / Sa bis 11:00 „am selben Tag“ (Angabe Payback-Shopseite).

## Blumoras Ausgangslage (Fakten aus Repo und Inhaber)

| Merkmal | Blumora (Quelle) |
|---|---|
| Liefergebiet | alle 23 Wiener Bezirke (`content/landing-pages.json`, Inhaber) |
| Liefertage / Zeitfenster | Mo–So, einstündige Fenster 9–22 Uhr (`landing-pages.json`) |
| Same-Day-Bestellschluss | Mo–Sa 18:30, So 17:45, solange ein Fenster frei ist (`settings.seo`, FAQ `f-express`) |
| Express | 1–2 Stunden **ohne Aufpreis**, je nach Verfügbarkeit (`settings.seo.defaultDescription`, FAQ `f-express`, Inhaber) |
| Liefergebühr | je Bezirk gratis / 4,90 € / 7,90 € (`landing-pages.json`, Migration 2026-11-24) |
| Preise | Sträuße ab 36,90 €; Trauerbuketts 88,90 €, Trauerkränze 165,90 € (`products.json`) |
| Sprachen | 25 Shop-Sprachen, 234 fremdsprachige Themenseiten + 41 deutsche |
| Service | persönlicher WhatsApp-Kundenservice (Inhaber), Lieferung an Hotels/Restaurants/Krankenhäuser (Inhaber, FAQ `f-business`) |
| Bewertungen | keine im Repo (`content/reviews.json` leer) → keine Sterne/Ratings verwenden |
| Abo | Inhalt vorhanden, aber deaktiviert (`settings.subscriptionEnabled: false`, `/blumen-abo` noindex) |

## Wettbewerber-Profile

### MO Blumen (moblumen.com) – stärkster SEO-Wettbewerber
- Shopify-Shop, Laden in 1200 Wien (laut eigener Seite). Sprachen: **DE, EN, RU, TR, AR**.
- Größe laut Sitemap: **158 Seiten** (`/pages/…`), **117 Blogartikel**, 12 Kollektionen.
- Taucht in fast allen gesehenen Suchen auf (EN, DE, RU, TR, BKS) – oft mehrfach.
- Themenseiten u. a.: `blumen-liefern-wien`, `blumen-wien`, `florist-wien`, `blumen-sonntag-wien`,
  `blumen-abo`, `blumen-bestellen-online`, `blumenstrauss-bestellen`, `rosen-kaufen`, `tulpen-kaufen-wien`,
  `pflanzen-kaufen-wien`, `trauerkranz-bestellen`, `trauerkranz-preise`, `blumen-friedhof-wien`,
  `blumen-urnenbeisetzung`, `blumen-zum-50-geburtstag`, `schwarze-rosen`, `regenbogen-rosen`,
  `blumen-verschicken-international`, EN: `get-well-flowers`, `bridal-bouquet-vienna`, `funeral-wreath-vienna`.
- **Städteseiten** für ganz Österreich (Graz, Linz, Salzburg, Innsbruck, Klagenfurt, …) – für Blumora
  irrelevant (Liefergebiet nur Wien).
- Großer Ratgeber-Bereich (Blumenbedeutung, Pflege je Blumenart, Feiertage).
- Selbstangaben: Same-Day bis 11:00/12:00/14:00 (widersprüchlich), Sonntag nur 12–17 Uhr,
  Liefergebühr 15 € (1200: 10 €).

### Fleurop Österreich (fleurop.at) – Netzwerk-Marke
- DE + EN. Sitemap: 548 Content-Seiten (überwiegend Magazin/Ratgeber), 286 Länderseiten
  („Blumen nach … senden“), Produktlisten.
- Listen u. a.: `express-lieferung-innerhalb-90-minuten`, `budgetlinie`/`budget`, `fuer-sie`, `fuer-ihn`,
  `fuer-arbeitskolleginnen`, `kundengeschenke`, `mitarbeitergeschenke`, `befoerderung`, `empfangsdeko`,
  Geschenksets (Schokolade, Teddy, Sekt), Saisonlisten (Valentinstag, Muttertag, Weihnachten, Silvester).
- Inhaltsseite „Fleurop Express innerhalb von 90 Minuten (ortsabhängig)“, während Geschäftszeiten.
- **Keine Wien-spezifische Landingpage** in der Sitemap gesehen; Fleurop setzt auf Marke und Produktlisten.
- Same-Day laut Suchergebnis: werktags bis 14:00, Sa bis 11:00.

### Fleuroom (fleuroom.at)
- Shopify, DE + EN, Shops in Wien und Baden (laut eigener Seite).
- Seiten: `blumenlieferung-wien`, **Bezirksseiten** (Leopoldstadt 1020, Donaustadt 1220, Favoriten 1100,
  Innere Stadt 1010 – mit echtem lokalem Text, z. B. Grätzl-Beispiele), Umland (Baden, Mödling,
  Klosterneuburg, Schwechat, Korneuburg), Anlässe (Geburtstag, Hochzeit, Geburt, Jahrestag,
  Gute Besserung, Trauer).
- Blog mit Suchintention: `blumen-heute-wien-liefern-lassen`, **`blumen-am-sonntag-wien`**
  („warum wir sonntags nicht liefern“), `was-kostet-ein-blumenstrauss-in-wien`.
- Selbstangaben: **keine Lieferung an Sonn- und Feiertagen**, Lieferung Mo–Sa 10–19 Uhr, Same-Day nur
  telefonisch/WhatsApp, online mindestens ein Werktag Vorlauf, Lieferung in Wien gratis.

### Maison Fleurie (maisonfleurie.at)
- Kleine Seite (15 URLs), **nur Deutsch**, „Blumenatelier Wien“.
- Seiten: `blumen-bestellen-in-wien`, `blumenstrauss-wien`, `rosen-wien`, `tulpen-wien`, Bezirke
  `blumen-doebling`, `blumen-waehring`, `blumen-hochzeit-wien`, `blumen-muttertag-wien`,
  `valentinstag-blumen-wien`, **`blumenlieferung-krankenhaus-friedhof`**.
- Selbstangaben: Lieferung in Wien gratis, täglich 9–21 Uhr inkl. Sonn- und Feiertage, Same-Day bis 16:00,
  Express in 3 Stunden für 14,99 €, Sträuße ca. 73–81 €.
- Krankenhaus-Seite: Adresse mit Haus/Station/Zimmer, Besuchs-/Empfangszeiten, Hinweis im Feld für den
  Boten, Kurier ruft Empfänger an, dezent duftende Sträuße empfohlen; Friedhof nur nach Absprache.

### Weitere in den Ergebnissen
- **Internationale Vermittler** (EN-Anfragen „send flowers to Vienna“): abcFlora, 1stinflowers,
  FloraQueen, 1800Flowers, Anthemion, Direct2Florist – generische Länder-/Stadtseiten, Same-Day meist nur
  bis 9:00–12:00.
- **Quick-Commerce**: Wolt (Blumen Bella, Blumengruss, Space Flower) – Ladenprodukte, kurze Lieferzeit.
- **Lokale Läden** (Herold/WKO-Einträge, vienna.at-, Falter-, 1000things-Listen): Blumen Kreativ
  (Same-Day bis 15:00), Blumen Stadler (Blumentaxi, Abo), Doll's Blumen, Blumen B&B. Diese dominieren
  vermutlich das lokale Kartenpaket bei „Blumen Wien“/„Florist Wien“ (Hypothese, nicht gemessen).
- **Vergleichs-/Testportale** (trusted.de, netzwelt.de, vergleich.org, ÖGVS/news.at) bei „Blumenversand“ –
  potentielle Linkquellen (externe Aktion, keine Käufe/Tauschgeschäfte).

## Themen-Matrix (● eigene Seite, ◐ Abschnitt/Blog, – nicht gesehen)

| Thema | Blumora | MO Blumen | Fleurop | Fleuroom | Maison Fleurie |
|---|---|---|---|---|---|
| Blumenlieferung Wien (Kern) | ● `/`, `/blumenversand-wien` | ● | – (Marke) | ● | ● |
| Same-Day / heute | ● `/blumen-heute-liefern-wien` (+24 Sprachen) | ◐ Blog | ◐ | ◐ Blog | ◐ |
| **Express (1–3 h)** | **– (nur FAQ)** | ◐ Blog | ● 90 min | – | ◐ 3 h |
| **Sonntag** | ◐ `/blumen-am-wochenende-liefern` | ● | – | ◐ (liefert nicht) | ◐ |
| **Krankenhaus** | **–** | ◐ (Get-Well EN) | – | – | ● |
| Hotel | ● nur EN | – | ◐ Empfangsdeko | – | – |
| Friedhof / Bestattung | – | ● | – | – | ◐ |
| Trauerkranz / Trauer | ● Kategorie + Anlass | ●● (Bestellen + Preise) | ● | ● | – |
| Rosen | ● Kategorie + Guide | ● | ● | ● | ● |
| Tulpen / Pflanzen / Blumenbox | ● Kategorien (Tulpen: 1 Produkt) | ● | ● | ● | ● (Tulpen) |
| Budget / günstig | ● `/guenstige-blumen-wien` | – | ● | ◐ Blog Preise | – |
| Blumen-Abo | ◐ (noindex, deaktiviert) | ● | ● (Nav) | – | – |
| Für wen (Mama, Chef, Kollegen …) | ● 12 Seiten | ◐ | ● | – | – |
| Firmen / Kundengeschenke | ● | – | ● | – | – |
| Feiertage (Valentin, Mutter, Advent, Weihnachten, Silvester, Frauentag) | ● (16 DE-Seiten) | ● | ● | ● (Kollektionen) | ● (2) |
| Bezirksseiten | – | – | – | ● 4 | ● 2 |
| Aus dem Ausland senden | ● alle Sprachen außer DE | ● | ● (umgekehrte Richtung) | – | – |
| Sprachen | **25** | 5 | 2 | 2 | 1 |
| Ratgeber/Blog (Pflege, Bedeutung) | – | ●●● (117 Artikel) | ●●● | ◐ | – |

## Gaps – nach Priorität

### P0 – strukturell (kostet heute Rankings in allen Sprachen)
1. **234 fremdsprachige Themenseiten nicht in der Sitemap** (`src/app/sitemap.ts` Z. 40/78). Kein
   Wettbewerber hat diese Sprachbreite – das ist Blumoras größter Burggraben, aber Google findet die
   Seiten nur über Querlinks zwischen Themenseiten.
2. **Keine Links von Startseite/Footer auf Themenseiten.** Wettbewerber (Fleuroom, Maison Fleurie)
   verlinken ihre Landingpages aus der Navigation/dem Footer.
3. **Saison jetzt**: Advent/Weihnachten/Silvester-Seiten existieren (DE), sind aber von der Startseite
   nicht verlinkt; EN hat keine Weihnachtsseite.

### P1 – Inhalte, bei denen Blumora objektiv stärker ist, es aber nicht sagt
4. **Express 1–2 h ohne Aufpreis** – auf keiner Themenseite. Fleurop hat eine Express-Seite (90 min,
   ortsabhängig), Maison Fleurie verlangt 14,99 € für 3 h.
5. **Sonntag 9–22 Uhr** – nur in einer Wochenend-Seite. MO Blumen hat eine eigene Sonntagsseite
   (12–17 Uhr), Fleuroom rankt mit einem Artikel darüber, dass sie sonntags **nicht** liefern.
6. **Bestellschluss 18:30 / So 17:45** – deutlich später als 11:00–16:00 bei allen gesehenen
   Wettbewerbern. Gehört prominent auf `/`, `/en`, alle Same-Day-Seiten (Fakt, kein Vergleich nennen).
7. **Krankenhaus-Lieferung** (DE + EN) fehlt; Maison Fleurie hat eine.
8. **Hotel/Restaurant DE** fehlt (EN vorhanden).
9. **Trauer mit hohem Bestellwert**: MO Blumen besetzt „Trauerkranz bestellen“, „Trauerkranz Preise“,
   „Blumen Friedhof Wien“. Blumora hat Kategorie + Anlass, aber ohne klare Rollen und ohne Infos zu
   Lieferung an Bestattung/Friedhof (Fakt beim Inhaber klären).

### P2 – sinnvoll, aber nachrangig
10. **DE-Seite für Absender aus Deutschland/Schweiz** (alle anderen Sprachen haben eine „aus dem
    Ausland“-Seite).
11. **Abo**: MO Blumen und Fleurop haben Abo-Seiten; Blumora rankt bereits (13,8), Seite ist aber noindex.
12. **Preis-Ratgeber** („Was kostet ein Blumenstrauß in Wien?“) als Abschnitt auf `/guenstige-blumen-wien`.

### P3 / bewusst nicht nachbauen
- **Bezirksseiten**: Fleuroom/Maison Fleurie haben 2–4 mit echtem Lokaltext. 23 Blumora-Bezirksseiten
  ohne eigenständigen Inhalt wären Doorway-Seiten. Stattdessen `/lieferung` mit Bezirks-/PLZ-Gebührentabelle
  aus `content/delivery-zones.json` und PLZ-Check.
- **Städteseiten Österreich** (MO): Blumora liefert nur in Wien → nicht relevant.
- **Großer Ratgeber-Blog** (MO 117 Artikel, Fleurop Magazin): langfristig möglich, aber geringer
  Bestell-Bezug; erst nach P0/P1. Wenn, dann wenige Artikel mit klarem Kaufbezug (z. B. „Blumen ins
  Krankenhaus – was ist erlaubt?“, „Trauerkranz: Schleife, Größe, Lieferung“).
- **Einzelseiten für Nischenblumen** (schwarze Rosen, Regenbogenrosen, Tulpen): Blumora hat je 1 Produkt →
  Produktseiten-Titles optimieren statt eigener Landingpages.

## Positionierungs-Botschaften (nur belegte Fakten)

Für Titles, H1-Unterzeilen und USP-Blöcke in allen Sprachen – keine Wettbewerber nennen, keine
Garantien versprechen, die es nicht gibt („je nach Verfügbarkeit“ beibehalten):
- Lieferung in alle 23 Bezirke, Montag bis Sonntag, Zeitfenster 9–22 Uhr.
- Heute noch: bestellen bis 18:30 Uhr (sonntags bis 17:45), solange ein Zeitfenster frei ist.
- Express in 1–2 Stunden ohne Aufpreis, je nach Verfügbarkeit.
- Liefergebühr je Bezirk gratis, 4,90 € oder 7,90 €.
- Von Wiener Partner-Floristen von Hand gebunden; Kurier ohne Zwischenstopp.
- Bestellen in 25 Sprachen; persönlicher WhatsApp-Service.

## Quellen (gelesen 2026-12-04/05)
- https://www.moblumen.com/sitemap.xml, https://www.moblumen.com/pages/blumen-sonntag-wien,
  https://www.moblumen.com/en/pages/blumen-liefern-wien, https://www.moblumen.com/en/pages/get-well-flowers
- https://www.fleurop.at/sitemap.xml, https://www.fleurop.at/de/s/fleurop-express
- https://fleuroom.at/sitemap.xml, https://fleuroom.at/blogs/news/blumen-am-sonntag-wien,
  https://fleuroom.at/pages/blumenlieferung-wien-favoriten-1100
- https://maisonfleurie.at/sitemap.xml, https://maisonfleurie.at/blumenlieferung-krankenhaus-friedhof
- https://www.euroflorist.at/ (HTTP 403), https://www.netzwelt.de/blumenversand/euroflorist-testbericht.html,
  https://trusted.de/blumenversand, https://www.payback.de/shop/euroflorist
- https://abcflora.com/collections/send-flowers-to-vienna-austria, https://1stinflowers.com/euro_city_U-Z/flowers_Vienna.html,
  https://floraqueen.com/send-flowers-to-austria, https://www.1800flowers.com/austria
- https://www.herold.at/gelbe-seiten/wien/dXRMm/blumen-kreativ/, https://www.vienna.at/sags-durch-die-blume-die-schoensten-blumengeschaefte-in-wien-im-ueberblick/5666852
- Hygiene (nur Titel gesehen, Inhalt vor Nutzung lesen):
  https://www.wien.gv.at/gesundheit/strukturen/hygiene/pdf/hygienearchiv-nr12a.pdf,
  https://krankenhaushygiene-infektionskontrolle.meduniwien.ac.at/fileadmin/content/OE/krankenhaushygiene-infektionskontrolle/dokumente/Hygienemappe/Hygienerichtlinien/042_Schnittblumen_vs03.pdf

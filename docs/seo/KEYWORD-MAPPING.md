# Keyword-Mapping Blumora (Stand 2026-12-05)

Ziel: Jedes relevante Suchthema bekommt **genau eine** primäre Blumora-URL. Gemessen wird am Ende
an profitablen organischen Bestellungen, nicht an der Zahl indexierter Seiten. Dieses Dokument
ist die Arbeitsgrundlage für On-Page-Arbeit, interne Verlinkung und neue Themenseiten.

## Spielregeln dieses Dokuments

- **Keine erfundenen Suchvolumen.** Wir haben keine Volumendaten. Die Spalte „Datenbasis“ sagt,
  worauf eine Zeile beruht:
  - **Search Console (Owner)** – Position aus den Angaben des Inhabers (Search Console, Stand 2026-12-03).
  - **Wettbewerber-Seite gesehen** – mindestens ein Wettbewerber hat eine eigene Seite für genau
    dieses Thema (Belege in [WETTBEWERB.md](./WETTBEWERB.md)). Das zeigt Relevanz, **nicht** Volumen.
  - **Hypothese** – plausible Suchanfrage ohne Daten. Vor größerem Aufwand in Search Console
    (Leistung → Suchanfragen) oder im Google-Ads-Keyword-Planer prüfen (die kleine Ads-Kampagne
    seit 2026-12-03 liefert ab jetzt echte Suchbegriffe – Bericht „Suchbegriffe“ wöchentlich ansehen).
- **Positionen** sind Durchschnittspositionen aus Search Console. „–“ = nicht bekannt.
  Welche Blumora-URL für eine Anfrage rankt, ist uns **nicht** bekannt (die Daten kamen ohne
  Seiten-Dimension). Wo die URL vermutet wird, steht „vermutlich“.
- **Priorität**
  - **P0** – Quick Win: Position 8–30 laut Search Console, oder ein struktureller Fehler, der viele
    Keywords gleichzeitig bremst, oder eine Saison-Frist in den nächsten ~6 Wochen.
  - **P1** – Kern-Umsatz-Thema, Blumora hat einen echten Vorteil (Lieferzeit, Sonntag, Express,
    Sprache), Seite existiert oder ist mit geringem Aufwand machbar.
  - **P2** – relevant, aber weniger Umsatz oder mehr Konkurrenz; nach P0/P1.
  - **P3** – Long Tail / später / nur bei Bedarf.
- **URL-Schema** (siehe `src/i18n/paths.ts`): Deutsch ohne Präfix, alle anderen Sprachen mit Präfix
  und übersetztem ersten Segment (`/en/flowers/rosen`). Kategorie-, Anlass- und Produkt-Slugs bleiben
  deutsch. Themenseiten (Landingpages) gibt es **pro Sprache eigenständig**
  (`content/landing-pages.json` = DE, `content/landing-pages-{locale}.json` = andere Sprachen) und
  liegen auf `/{slug}` bzw. `/{locale}/{slug}`.
- „**neu nötig**“ heißt: Es gibt heute keine passende URL. Neue Seiten nur, wenn sie echten,
  eigenständigen Nutzen haben (keine Doorway-Seiten, keine Bezirks-/Stadt-Massenseiten).

## Wichtigste Befunde vorab

1. **Die 234 fremdsprachigen Themenseiten fehlen in der Sitemap.** `src/app/sitemap.ts` (Zeile 40 und 78)
   ruft `getLandingPages()` nur für Deutsch auf. Live-Sitemap (2.646 URLs) enthält z. B. weder
   `/en/send-flowers-vienna` noch `/en/same-day-flower-delivery-vienna` – genau die Seiten für die
   englischen Anfragen, bei denen wir schon auf Seite 3–4 stehen. Gleichzeitig stehen ~2.400
   übersetzte Produkt-URLs in der Sitemap.
2. **Themenseiten sind von Startseite, Header und Footer aus nicht verlinkt.** Die Live-Startseite `/`
   und `/en` enthalten keinen einzigen Link auf eine Themenseite (auch nicht auf `/blumenversand-wien`
   oder `/en/send-flowers-vienna`). Themenseiten verlinken nur untereinander („Insel“).
3. **Englisch ist näher an Seite 1 als Deutsch** (24–40 vs. 58–76). Der englische SERP für
   „flower delivery vienna“ ist dünner besetzt (MO Blumen, internationale Vermittler wie abcFlora,
   1stinflowers, FloraQueen). Der schnellste Hebel liegt im englischen Cluster.
4. **Blumoras echte Vorteile stehen auf keiner Themenseite:** Express in 1–2 Stunden ohne Aufpreis
   (nur in `settings.seo.defaultDescription` und FAQ `f-express`), Bestellschluss 18:30 / sonntags
   17:45 (Wettbewerber: 11–16 Uhr), Sonntagslieferung mit Zeitfenstern 9–22 Uhr.
5. **„blumenabo wien“ steht auf 13,8 – aber `/blumen-abo` ist `noindex` und zeigt „derzeit nicht
   verfügbar“** (`settings.subscriptionEnabled: false`). Inhaber-Entscheidung nötig.

---

## 1. Englisch – Kern-Cluster „flower delivery vienna“ (größter Quick Win)

| Keyword | Sprache | Suchintention | Blumora-URL (primär) | Position | Prio | Begründung | Datenbasis |
|---|---|---|---|---|---|---|---|
| flower delivery vienna austria | en | transaktional, lokal (oft aus dem Ausland gesucht) | `/en` (vermutlich rankende URL; Title „Blumora – Flower Delivery in Vienna, Austria“) | 24,4 | **P0** | Steht schon auf Seite 3; exakter Title-Match auf `/en`. Hebel: Sitemap-Fix (Themenseiten), interne Links mit diesem Anker, USP-Block (Same-Day bis 18:30, Express 1–2 h, Sonntag, 23 Bezirke) auf `/en`. Kein Neubau nötig. | Search Console (Owner) |
| flowers delivery vienna | en | transaktional | `/en` | 31,6 | **P0** | Gleicher Cluster wie oben, knapp über 30; profitiert von denselben Maßnahmen. | Search Console (Owner) |
| flower delivery vienna | en | transaktional | `/en` | 35,1 | **P0** (Cluster) | Gleicher Cluster; nicht separat optimieren, sondern über `/en` mitziehen. | Search Console (Owner) |
| same day flower delivery vienna | en | transaktional, dringend | `/en/same-day-flower-delivery-vienna` | 40,5 | **P1** | Seite existiert, ist aber **nicht in der Sitemap** und nur über andere Themenseiten verlinkt. Express-Abschnitt (1–2 h, ohne Aufpreis) und Sonntag ergänzen. Starker Vorteil: Bestellschluss 18:30 vs. 12:00–14:00 bei Wettbewerbern. | Search Console (Owner) |
| express flower delivery vienna | en | transaktional, sehr dringend | `/en/same-day-flower-delivery-vienna` (Abschnitt „Express delivery in 1–2 hours“) | – | P1 | MO Blumen hat einen Express-Artikel, Fleurop eine Express-Seite (90 min, ortsabhängig). Keine eigene URL – Same-Day-Seite deckt die Intention ab. | Wettbewerber-Seite gesehen |
| sunday flower delivery vienna | en | transaktional | `/en/same-day-flower-delivery-vienna` (Abschnitt) – eigene Seite erst, wenn Search Console Nachfrage zeigt | – | P1 | MO Blumen hat eine eigene EN-Seite „Flowers on Sunday Vienna“ (Lieferung nur 12–17 Uhr). Blumora: Zeitfenster 9–22 Uhr auch sonntags. | Wettbewerber-Seite gesehen |
| send flowers to vienna | en | transaktional, Absender meist im Ausland | `/en/send-flowers-vienna` | – | P1 | Seite existiert, nicht in Sitemap, von `/en` nicht verlinkt. Internationale Vermittler (abcFlora, Anthemion, 1800Flowers) besetzen den SERP mit generischen Seiten – lokaler Anbieter mit EN-Checkout ist ein Vorteil. | Wettbewerber-Seite gesehen |
| send flowers to vienna from usa / from uk | en | transaktional | `/en/send-flowers-from-abroad` | – | P1 | Inhaber: Kunden aus mehreren Ländern, 43 % des Umsatzes aus nicht-deutschen Shop-Versionen. MO Blumen schreibt eigene Ratgeber dazu. | Wettbewerber-Seite gesehen |
| florist vienna | en | gemischt (Laden vs. Lieferung) | `/en/florist-vienna` | – | P2 | Lokale-Pack-Intention (Ladengeschäfte); Blumora hat keinen eigenen Laden, nur Partner-Floristen → Seite ehrlich als „online florist“ positionieren. | Wettbewerber-Seite gesehen (MO „flower-shop-vienna“) |
| order flowers online vienna | en | transaktional | `/en/flowers` | – | P2 | Shop-Übersicht hat passenden Title („Order Flowers Online for Delivery in Vienna, Austria“). | Wettbewerber-Seite gesehen (MO „order-flowers-online“) |
| flower delivery to hotel vienna / flowers for hotel guests vienna | en | transaktional (Touristen, Geschäftsreisende) | `/en/flowers-for-hotel-guests-vienna` | – | P1 | Inhaber-Stärke (Hotels); Seite existiert, aber unverlinkt und nicht in Sitemap. SERP zeigt fast nur Vienna (Virginia) → geringe Konkurrenz für Vienna, Austria. | Hypothese (SERP-Sichtung) |
| hospital flower delivery vienna / get well flowers vienna | en | transaktional | `/en/occasions/gute-besserung` (existiert) + **neu nötig**: eine EN-Seite „Flowers to a hospital in Vienna“ | – | P1 | Inhaber-Stärke (Krankenhäuser); MO Blumen hat „get-well-flowers“. Eine Seite, nicht pro Krankenhaus. | Wettbewerber-Seite gesehen |
| funeral flowers vienna / funeral wreath vienna | en | transaktional, hoher Warenkorb | `/en/funeral-flowers-vienna` (Guide) + `/en/flowers/trauer` (Produkte) | – | P1 | Kränze 165,90 €, Buketts 88,90 € → hoher Bestellwert. MO Blumen hat „funeral-wreath-vienna“. Rollen klar trennen. | Wettbewerber-Seite gesehen |
| roses delivery vienna | en | transaktional | `/en/roses-delivery-vienna` (Guide) + `/en/flowers/rosen` (Kategorie) | – | P2 | 48 von 73 Produkten enthalten Rosen; Kannibalisierung zwischen beiden URLs beobachten. | Hypothese |
| valentine's day flowers vienna | en | saisonal, transaktional | `/en/valentines-day-flowers-vienna` | – | P1 (Frist: bis Mitte Jänner indexiert und verlinkt) | 14.02.2027 ist ein Sonntag – Sonntagslieferung ist ein Argument. | Hypothese |
| christmas flowers vienna / christmas flower delivery vienna | en | saisonal | **neu nötig** (nur wenn bis ~10.12. machbar; sonst für 2027 planen) | – | P2 | DE hat `/blumen-zu-weihnachten`, EN nicht. Kurzes Zeitfenster. | Hypothese |
| birthday flowers vienna | en | transaktional | `/en/occasions/geburtstag` | – | P2 | 50 Produkte mit Anlass Geburtstag. | Hypothese |
| mothers day flowers vienna | en | saisonal | `/en/mothers-day-flowers-vienna` | – | P3 (Frist April) | Mai 2027. | Hypothese |
| corporate flowers vienna | en | B2B | `/en/corporate-flowers-vienna` | – | P3 | Firmenkunden laufen „auf Anfrage“. | Hypothese |
| flower subscription vienna | en | wiederkehrend | `/en/blumen-abo` (noindex) | – | P2 (abhängig von Abo-Entscheidung) | Siehe „blumenabo wien“. | Wettbewerber-Seite gesehen (MO „blumen-abo“) |

## 2. Deutsch – Kern-Cluster

| Keyword | Sprache | Suchintention | Blumora-URL (primär) | Position | Prio | Begründung | Datenbasis |
|---|---|---|---|---|---|---|---|
| blumenabo wien | de | wiederkehrender Kauf | `/blumen-abo` – **heute `noindex`, Abo deaktiviert** | 13,8 | **P0 (Entscheidung)** | Einziges DE-Keyword in Quick-Win-Reichweite. Inhalt ist vorhanden (`content/subscription.json`: Small 34,90 €, Medium 49,90 €, Large 74,90 €), aber `settings.subscriptionEnabled = false`. Option A: Inhaber kann Abo liefern → einschalten, indexieren, ausbauen. Option B: nicht lieferbar → so lassen (kein Fake-Angebot). Welche URL heute rankt, in Search Console prüfen. | Search Console (Owner) |
| blumen bestellen wien | de | transaktional | `/` (Startseite; vermutlich) | 58,6 | P1 | Hochwertigster DE-Begriff, starke Konkurrenz (lokale Floristen, MO Blumen, Fleurop, Wolt). Hebel: Startseite als primäre URL festlegen, Titel/H1 schärfen, Themenseiten verlinken, Linkaufbau (extern). | Search Console (Owner) |
| blumenversand wien | de | transaktional | `/` **oder** `/blumenversand-wien` – Kannibalisierung, eine URL festlegen | 66,3 | P1 | Startseite (H1 „Blumenversand in ganz Wien“) und `/blumenversand-wien` (Title „Blumenversand Wien – Blumen liefern lassen“) zielen auf dasselbe. Empfehlung: Startseite = „Blumen bestellen & liefern lassen in Wien“; `/blumenversand-wien` = „Blumenversand Wien: Kosten, Lieferzeiten, Ablauf“ (Info-Intention) und prominent von der Startseite verlinkt. Vorher in Search Console prüfen, welche URL Impressionen bekommt. | Search Console (Owner) |
| blumen online bestellen wien | de | transaktional | `/blumen` | 76,2 | P1 | Title passt bereits („Blumen online bestellen & liefern lassen in Wien“). Shop-Seite braucht Einleitungstext + Links zu Themenseiten. | Search Console (Owner) |
| blumen liefern wien / blumen liefern lassen wien | de | transaktional | `/` | – | P1 | Startseiten-Title „Blumora – Blumen liefern lassen in Wien“ passt. MO Blumen hat eigene Seite „blumen-liefern-wien“. | Wettbewerber-Seite gesehen |
| blumenlieferung wien | de | transaktional | `/` (Info: `/lieferung`) | – | P1 | Fleuroom: eigene Seite „blumenlieferung-wien“. | Wettbewerber-Seite gesehen |
| blumenstrauß wien / blumenstrauß bestellen wien | de | transaktional | `/blumen` | – | P1 | Maison Fleurie „blumenstrauss-wien“, MO „blumenstrauss-bestellen“. | Wettbewerber-Seite gesehen |
| blumen heute liefern wien / blumen same day wien | de | transaktional, dringend | `/blumen-heute-liefern-wien` | – | P1 | Seite existiert; Bestellschluss 18:30 (So 17:45) schlägt Fleurop (14:00), Maison Fleurie (16:00), MO Blumen (11–14 Uhr je nach Seite). Fleuroom rankt mit Blogartikel „blumen-heute-wien-liefern-lassen“. | Wettbewerber-Seite gesehen |
| blumen express wien / express blumenlieferung wien | de | transaktional, sehr dringend | `/blumen-heute-liefern-wien` (neuer H2-Abschnitt „Express in 1–2 Stunden“, FAQ `f-express` einbinden) | – | P1 | Express steht auf **keiner** Themenseite. Fleurop: Express-Seite (90 min, ortsabhängig). Maison Fleurie: Express 3 h für 14,99 €. Blumora: 1–2 h ohne Aufpreis. | Wettbewerber-Seite gesehen |
| blumen sonntag wien / blumen am sonntag liefern wien | de | transaktional | `/blumen-am-wochenende-liefern` (Title/H1 auf „Sonntag“ zuspitzen; URL bleibt) | – | P1 | MO Blumen: eigene Seite „blumen-sonntag-wien“ (nur 12–17 Uhr). Fleuroom rankt mit Artikel „Blumen am Sonntag in Wien – warum wir sonntags nicht liefern“. Blumora liefert sonntags 9–22 Uhr. | Wettbewerber-Seite gesehen |
| blumen ins krankenhaus wien / blumen krankenhaus liefern | de | transaktional + Info (Regeln) | **neu nötig**: `/blumen-ins-krankenhaus-liefern-wien` | – | P1 | Inhaber-Stärke. Maison Fleurie hat „blumenlieferung-krankenhaus-friedhof“. Inhalt: Adresse mit Station/Zimmer, Übergabe am Empfang/Station, Hinweis auf Hygieneregeln (Krankenhäuser können Schnittblumen auf einzelnen Stationen einschränken → vorher auf der Station fragen; es gibt Hygiene-Richtlinien von MedUni Wien und MA 15 zu Blumen – Inhalte vor Verwendung lesen, nichts erfinden). Eine Seite, keine Seite je Spital. | Wettbewerber-Seite gesehen |
| gute besserung blumen wien | de | transaktional | `/anlaesse/gute-besserung` | – | P2 | Von der neuen Krankenhaus-Seite aus verlinken (Produkte). Fleuroom: „gute-besserung-blumen“. | Wettbewerber-Seite gesehen |
| blumen ins hotel liefern wien | de | transaktional | **neu nötig**: `/blumen-ins-hotel-liefern-wien` (DE-Gegenstück zur EN-Hotelseite; Restaurants mitbehandeln) | – | P2 | Inhaber-Stärke (Hotels, Restaurants). FAQ `f-business` existiert schon. | Hypothese |
| blumen ins büro liefern wien | de | B2B | `/blumen-ins-buero-liefern` | – | P3 | Seite existiert. | Hypothese |
| trauerkranz wien / trauerkranz bestellen wien | de | transaktional, hoher Warenkorb | `/blumen/trauer` | – | P1 | 5 Kränze à 165,90 €, 6 Buketts à 88,90 € → höchster Bestellwert im Sortiment. MO Blumen: „trauerkranz-bestellen“, „trauerkranz-preise“. | Wettbewerber-Seite gesehen |
| trauerblumen wien / blumen begräbnis wien | de | transaktional | `/anlaesse/trauer` | – | P1 | Zwei URLs für ähnliche Intention (`/blumen/trauer` vs. `/anlaesse/trauer`) → Rollen trennen: Kategorie = Kranz/Bukett kaufen, Anlass = Trauerblumen allgemein + Hinweise. Fleuroom: „trauerblumen-wien“. | Wettbewerber-Seite gesehen |
| blumen friedhof wien / kranz zur bestattung liefern | de | transaktional | `/anlaesse/trauer` (Abschnitt) – nur wenn Lieferung an Friedhof/Bestattung vom Inhaber bestätigt ist ([…]) | – | P2 | MO Blumen „blumen-friedhof-wien“, Maison Fleurie (Friedhof nur nach Absprache). Prozess nicht im Repo dokumentiert → Fakt beim Inhaber erfragen. | Wettbewerber-Seite gesehen |
| rosen liefern wien / rosen bestellen wien | de | transaktional | `/rosen-liefern` (Guide) vs. `/blumen/rosen` (Kategorie) – eine primäre URL festlegen | – | P1 | Kannibalisierungs-Paar. Empfehlung: `/blumen/rosen` = „Rosen bestellen Wien“, `/rosen-liefern` = Ratgeber (Farben, Größen 9–99 Rosen) mit Link zur Kategorie. Maison Fleurie „rosen-wien“, MO „rosen-kaufen“. | Wettbewerber-Seite gesehen |
| rote rosen liefern wien / 99 rosen / 100 rosen wien | de | transaktional, hoher Warenkorb | `/blumen/rosen` (Abschnitt Größen) | – | P2 | Größen bis XXXL mit 99 Rosen sind im Sortiment. | Hypothese |
| schwarze rosen / blaue rosen / regenbogenrosen wien | de | transaktional, Nische | Produktseiten (`/produkt/blackroses`, `/produkt/blaueliebe`, Regenbogenrosen-Produkt) | – | P3 | MO Blumen hat eigene Seiten. Bei Blumora reichen Produktseiten mit gutem Title; keine Extra-Landingpages. | Wettbewerber-Seite gesehen |
| tulpen wien / tulpen liefern wien | de | saisonal | `/produkt/tulpenstrauss` | – | P3 (Frühling) | Nur 1 Tulpen-Produkt → keine eigene Seite (wäre dünn). Maison Fleurie und MO haben Seiten. | Wettbewerber-Seite gesehen |
| pflanzen liefern wien / orchidee liefern wien | de | transaktional | `/blumen/pflanzen` | – | P3 | 6 Pflanzen-Produkte. MO „pflanzen-kaufen-wien“. | Wettbewerber-Seite gesehen |
| blumenbox wien | de | transaktional | `/blumen/blumenboxen` | – | P2 | 2 Produkte (69,90 / 88,90 €). Fleuroom und MO haben Kollektionen. | Wettbewerber-Seite gesehen |
| günstige blumen wien / blumen unter 40 euro | de | preisbewusst | `/guenstige-blumen-wien` (Guide) vs. `/blumen/unter-40` (Kategorie) | – | P2 | Kannibalisierungs-Paar; Guide verlinkt Kategorie. Fleurop hat „Budget“-Listen. | Wettbewerber-Seite gesehen |
| was kostet ein blumenstrauß wien | de | Info vor Kauf | `/guenstige-blumen-wien` (FAQ-Abschnitt mit echten Preisen ab 36,90 €) | – | P3 | Fleuroom-Blogartikel genau zu diesem Thema. | Wettbewerber-Seite gesehen |
| gratis blumenlieferung wien | de | preisbewusst | `/gratis-blumenlieferung-wien` | – | P3 | Gebühren 0 / 4,90 / 7,90 € je Bezirk. | Hypothese |
| blumen zum geburtstag wien / geburtstagsblumen liefern | de | transaktional | `/blumen-zum-geburtstag` vs. `/anlaesse/geburtstag` – eine primäre URL festlegen | – | P1 | Größter Anlass (50 Produkte). Kannibalisierungs-Paar. Fleuroom und MO haben eigene Seiten. | Wettbewerber-Seite gesehen |
| blumen zum 50. geburtstag | de | transaktional | `/blumen-zum-geburtstag` (Abschnitt, keine eigene Seite) | – | P3 | MO hat eigene Seite. | Wettbewerber-Seite gesehen |
| florist wien / blumen wien | de | gemischt, stark lokal (Maps) | `/` | – | P2 | Lokales Pack wird von Ladengeschäften dominiert; Blumora hat keinen eigenen Laden. Kein Neubau, Startseite + Über-uns. | Hypothese |
| blumen nach wien schicken aus deutschland / aus der schweiz | de | transaktional, Absender im Ausland | **neu nötig** (eine DE-Seite für Absender außerhalb Österreichs) | – | P2 | Alle anderen Sprachen haben eine „aus dem Ausland“-Seite, Deutsch nicht. Ob deutsche/Schweizer Absender relevant sind: Bestellungen nach Rechnungsland prüfen. | Hypothese |
| blumen [bezirk] wien (z. B. blumen döbling, blumenlieferung favoriten) | de | lokal | `/lieferung` (Bezirks-/Gebührentabelle) – **keine 23 Bezirksseiten** | – | P3 | Fleuroom (4 Bezirke) und Maison Fleurie (2 Bezirke) haben Bezirksseiten. Massenseiten wären Doorway-Risiko. | Wettbewerber-Seite gesehen |
| blumen mödling / baden / klosterneuburg | de | lokal | – (nicht im Liefergebiet) | – | – | Kein Ziel: Lieferung nur in Wien. | Wettbewerber-Seite gesehen (Fleuroom) |
| blumen anonym verschicken | de | Info/transaktional | `/blumen-anonym-verschicken` | – | P3 | Existiert. | Hypothese |

## 3. Deutsch – Saison (Frist beachten)

| Keyword | Sprache | Suchintention | Blumora-URL (primär) | Position | Prio | Begründung | Datenbasis |
|---|---|---|---|---|---|---|---|
| adventskranz liefern wien | de | saisonal jetzt | `/adventskranz-liefern-wien` | – | **P0 (bis ~20.12.)** | Saison läuft. Sofort von Startseite verlinken. Fleuroom-Kollektion „adventkranze“. | Wettbewerber-Seite gesehen |
| weihnachtsblumen wien / blumen zu weihnachten liefern wien | de | saisonal jetzt | `/blumen-zu-weihnachten` | – | **P0 (bis 24.12.)** | Saison läuft; Weihnachtskränze im Sortiment. Startseiten-Link. Fleurop „aktuell-weihnachten“. | Wettbewerber-Seite gesehen |
| blumen silvester / glücksbringer silvester wien | de | saisonal | `/silvester-neujahr-blumen` | – | P1 (bis 31.12.) | MO „silvester-gluecksbringer“. | Wettbewerber-Seite gesehen |
| weihnachtsfeier blumen / kundengeschenke blumen weihnachten | de | B2B saisonal | `/weihnachtsfeier-blumen`, `/kundengeschenke-blumen` | – | P2 | Fleurop: „kundengeschenke“, „mitarbeitergeschenke“. | Wettbewerber-Seite gesehen |
| valentinstag blumen wien | de | saisonal | `/valentinstag-blumen-wien` | – | **P1 (Frist: Mitte Jänner indexiert + Startseiten-Link ab ~20.01.)** | 14.02.2027 = Sonntag (steht schon auf der Seite). Maison Fleurie, Fleuroom, MO haben Seiten. | Wettbewerber-Seite gesehen |
| frauentag blumen wien | de | saisonal | `/weltfrauentag-blumen` | – | P2 (Frist Februar) | Fleurop, MO haben Seiten. | Wettbewerber-Seite gesehen |
| muttertag blumen wien | de | saisonal | `/muttertag-blumen-wien` | – | P2 (Frist April) | Maison Fleurie, MO, Fleuroom. | Wettbewerber-Seite gesehen |
| blumen hochzeit wien | de | transaktional | `/anlaesse/hochzeit` | – | P3 | Nur 5 passende Produkte; Brautsträuße nicht im Sortiment. | Wettbewerber-Seite gesehen |

## 4. Weitere Sprachen (Themenseiten existieren, sind aber nicht in der Sitemap)

Positionen sind nicht bekannt. Priorisierung nach (a) Sprachgruppen mit vielen Menschen in Wien bzw.
vielen Absendern im Ausland (Hypothese) und (b) Wettbewerbsdichte: MO Blumen bietet nur DE, EN, RU,
TR, AR an; in allen anderen Sprachen wurde kein Wien-Anbieter mit eigener Sprachversion gesehen.
**Vor weiterer Arbeit: Umsatz je Shop-Sprache aus dem Admin ziehen** (Inhaber: 43 % aus nicht-deutschen
Versionen – welche Sprachen genau, ist hier nicht bekannt).

| Keyword | Sprache | Suchintention | Blumora-URL (primär) | Position | Prio | Begründung | Datenbasis |
|---|---|---|---|---|---|---|---|
| viyana çiçek gönder / viyana'ya çiçek gönder | tr | transaktional | `/tr/viyanaya-cicek-gonder` | – | P1 | Große türkischsprachige Community in Wien (Hypothese). SERP-Sichtung: türkische Plattformen (Çiçeksepeti) liefern nicht nach Wien, MO Blumen nur mit generischen EN-Seiten. | Hypothese (SERP-Sichtung) |
| türkiye'den viyana'ya çiçek gönder | tr | transaktional, Absender im Ausland | `/tr/turkiyeden-viyanaya-cicek-gonder` | – | P1 | Auslandsabsender = Inhaber-Stärke „internationale Bestellungen“. | Hypothese |
| viyana aynı gün çiçek teslimatı | tr | dringend | `/tr/viyana-ayni-gun-cicek-teslimati` | – | P2 | Express-Abschnitt ergänzen. | Hypothese |
| dostava cvijeća beč | bks | transaktional | `/bks/dostava-cvijeca-bec` | – | P1 | SERP-Sichtung: keine Wiener Anbieterseite auf BKS gefunden. | Hypothese (SERP-Sichtung) |
| slanje cvijeća u beč (iz srbije / hrvatske / bih) | bks | Auslandsabsender | `/bks/slanje-cvijeca-u-bec` | – | P1 | | Hypothese |
| доставка цветов вена | ru | transaktional | `/ru/dostavka-cvetov-vena` | – | P1 | MO Blumen hat eine RU-Version → einziger direkter Wettbewerber. | Wettbewerber-Seite gesehen (MO /ru) |
| цветы в вену из-за рубежа | ru | Auslandsabsender | `/ru/cvety-v-venu-iz-za-rubezha` | – | P1 | | Hypothese |
| доставка квітів відень | uk | transaktional | `/uk/dostavka-kvitiv-viden` | – | P1 | Ukrainische Community in Wien + Absender aus der Ukraine (Hypothese). | Hypothese |
| квіти з україни до відня | uk | Auslandsabsender | `/uk/kvity-z-ukrainy-do-vidnia` | – | P1 | | Hypothese |
| توصيل ورد فيينا | ar | transaktional | `/ar/tawsil-ward-vienna` | – | P2 | MO Blumen hat AR-Version. | Wettbewerber-Seite gesehen (MO /ar) |
| dostawa kwiatów wiedeń | pl | transaktional | `/pl/dostawa-kwiatow-wieden` | – | P2 | | Hypothese |
| livrare flori viena | ro | transaktional | `/ro/livrare-flori-viena` | – | P2 | | Hypothese |
| virágküldés bécs | hu | transaktional | `/hu/viragkuldes-becs` | – | P2 | | Hypothese |
| consegna fiori vienna / inviare fiori a vienna | it | transaktional | `/it/consegna-fiori-vienna`, `/it/inviare-fiori-a-vienna` | – | P2 | Touristen/Absender aus Italien (Hypothese). | Hypothese |
| livraison fleurs vienne autriche | fr | transaktional | `/fr/livraison-fleurs-vienne` | – | P2 | Achtung: „Vienne“ ist auch eine französische Stadt → „Autriche“ im Title behalten (ist drin). | Hypothese |
| enviar flores a viena | es | transaktional | `/es/enviar-flores-viena` | – | P2 | | Hypothese |
| доставка на цветя виена | bg | transaktional | `/bg/dostavka-na-tsvetya-viena` | – | P3 | | Hypothese |
| doručenie kvetov viedeň / rozvoz květin vídeň | sk / cs | transaktional | `/sk/dorucenie-kvetov-viden`, `/cs/rozvoz-kvetin-viden` | – | P3 | | Hypothese |
| dostava rož dunaj | sl | transaktional | `/sl/dostava-roz-dunaj` | – | P3 | | Hypothese |
| ارسال گل در وین | fa | transaktional | `/fa/ersal-gol-dar-vien` | – | P3 | | Hypothese |
| bloemen versturen wenen / skicka blommor till wien / send blomster til wien / lähetä kukkia wieniin | nl / sv / no / da / fi | Auslandsabsender | jeweilige „send/versturen“-Seite (6 Seiten je Sprache) | – | P3 | Kleine Sprachgruppen; Wert vor allem für Absender aus dem Ausland. | Hypothese |
| dërgo lule në vjenë | sq | transaktional | `/sq/dergo-lule-ne-vjene` | – | P3 | | Hypothese |
| (tschetschenisch) | ce | transaktional | `/ce/venakh-zezagash-dakhachor` | – | P3 | Kaum Suchnachfrage über Google zu erwarten (Hypothese); Wert eher für Empfehlungen/Messenger. | Hypothese |

## 5. Was daraus konkret folgt (Reihenfolge)

1. **Sitemap um alle Themenseiten aller Live-Sprachen ergänzen** (`src/app/sitemap.ts`), ohne
   hreflang-Alternates zwischen verschiedensprachigen Themenseiten (sie sind keine Übersetzungen
   voneinander). Unit-Test: Sitemap enthält `/en/send-flowers-vienna` und `/tr/viyanaya-cicek-gonder`.
2. **Interne Verlinkung**: Startseite je Sprache verlinkt die 4–8 wichtigsten Themenseiten dieser
   Sprache (EN: send-flowers-vienna, same-day, from-abroad, hotel, funeral, roses; DE: heute liefern,
   Wochenende/Sonntag, Weihnachten/Advent saisonal, Geburtstag, Trauer). Footer-Block „Beliebt“ mit
   denselben Links. Überschrift möglichst mit vorhandenem Message-Key; neuer Key → alle 25 Sprachen.
3. **EN-Cluster schärfen**: `/en` = „Flower delivery Vienna, Austria“ (USP-Block mit echten Daten:
   Same-Day bis 18:30, So bis 17:45, Express 1–2 h ohne Aufpreis, 23 Bezirke, Gebühren 0/4,90/7,90 €,
   25 Sprachen, WhatsApp-Support). `/en/send-flowers-vienna` = Absender-Perspektive.
4. **Express- und Sonntag-Abschnitte** in alle Same-Day-Seiten (DE + 24 Sprachen) per
   Content-Migration (`src/lib/content-migrations.ts`, nur fehlende Abschnitte ergänzen, Admin-Edits
   nicht überschreiben) + Unit-Test.
5. **Neue Seiten (wenige, mit echtem Nutzen):** DE + EN „Blumen ins Krankenhaus“, DE „Blumen ins Hotel“
   (Restaurants inklusive). Jeweils per Content-Migration, Unit-Test.
6. **Kannibalisierungs-Paare entflechten** (Titles/H1/Anker, keine URL-Löschung):
   `/` ↔ `/blumenversand-wien`, `/blumen/rosen` ↔ `/rosen-liefern`,
   `/anlaesse/geburtstag` ↔ `/blumen-zum-geburtstag`, `/blumen/unter-40` ↔ `/guenstige-blumen-wien`,
   `/blumen/trauer` ↔ `/anlaesse/trauer`, `/en` ↔ `/en/send-flowers-vienna` ↔ `/en/florist-vienna`.
7. **Abo-Entscheidung** (Inhaber) für „blumenabo wien“.

## 6. Offene externe Aktionen (nicht im Repo lösbar)

- Search Console: Leistungsbericht mit Dimension **Seite × Suchanfrage** exportieren (letzte 3 Monate),
  um die rankende URL je Keyword zu bestimmen; danach dieses Mapping aktualisieren.
- Search Console: nach dem Sitemap-Fix Sitemap neu einreichen; 5–10 wichtigste Themenseiten per
  URL-Prüfung zur Indexierung anmelden.
- Google Ads: Suchbegriff-Bericht der neuen Kampagne wöchentlich exportieren → echte Nachfrage-Signale
  für die „Hypothese“-Zeilen.
- Umsatz je Shop-Sprache und je Rechnungsland aus dem Admin ziehen → Sprach-Prioritäten in Abschnitt 4
  bestätigen oder umsortieren.
- Inhaber-Fakten klären: Lieferung an Friedhof/Bestattung möglich? ([…]); Abo lieferbar? ([…]);
  Ablauf Krankenhaus-Übergabe (Empfang oder Station?) ([…]).
- Altdomain: `bloomery.at/*` leitet auf `blumora.at/de/*` und von dort erneut auf `blumora.at/*`
  (zwei 308-Sprünge). Beim Hoster der Altdomain direkt auf die Endadresse umleiten (deutsche Pfade
  ohne `/de`).

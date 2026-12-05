# Interne Verlinkung Blumora (Stand 2026-12-05)

Analyse des internen Link-Graphen aus Code und Live-Stichprobe (blumora.at, 16 Seiten per `curl`,
nur Lesezugriffe) plus ein konkretes, datengetriebenes Verlinkungssystem mit Datei-Plan und Tests.
Bezug: [KEYWORD-MAPPING.md](./KEYWORD-MAPPING.md) (welche URL welches Thema trägt) und
[INTERNATIONAL.md](./INTERNATIONAL.md) (I-1: Sitemap/hreflang der fremdsprachigen Themenseiten).
Überschneidungen sind unten markiert – **jede Maßnahme nur einmal umsetzen**.

Grundsätze: Links nur dort, wo sie dem Besucher weiterhelfen; Ankertexte = vorhandene, von Menschen
geschriebene Titel bzw. übersetzte Anlass-/Kategorie-/Produktnamen in der Seitensprache; höchstens
6 Links pro Modul; **keine** Footer-Linkfarm, keine Bezirks-/Kombinationsseiten, kein versteckter Text.

---

## 1. Ist-Zustand: der Link-Graph

### 1.1 Globale Navigation

| Element | Datei | Was im HTML steht (crawlbar) |
|---|---|---|
| Header, Hauptnavigation | `src/components/layout/header.tsx:45-54` | `/blumen`, `/anlaesse`, `/blumen/rosen`, `/blumen/pflanzen`, `/geschenksets`, `/lieferung`, `/ueber-uns` (+ CTA `/blumen`) |
| Mega-Menü (Kategorien, „Heute lieferbar“, Anlässe) | `header.tsx:108-163` | **nicht im HTML** – Inhalt wird erst bei Hover gerendert (`mega === "blumen" && …`). Der Quick-Link „Heute lieferbar“ zeigt außerdem auf `/blumen?sameday=1` (Filter-URL = `noindex`). |
| Mobile-Menü | `header.tsx:166-204` | nur im geöffneten Drawer |
| Footer | `src/components/layout/footer.tsx:21-44` | Shop (4), 6 Anlässe, Service (7), Unternehmen/Recht (7). **Keine** Themenseite. |

### 1.2 Startseite (`src/app/[locale]/(shop)/page.tsx`)

Live `/` und `/en`: je **51 eindeutige interne Links**, davon 14 Produkte, 10 Kategorien, 8 Anlässe,
Service/Recht. **0 Themenseiten (Landingpages).** Gleiches Bild auf `/fr` (und laut
INTERNATIONAL.md auf en/tr/ru/it/es/ro/bg).

Module: Bestseller (8 Produkte), OccasionGrid (6 Anlässe, `homepage.json occasions.slugs`),
Geschenkfinder, Collections (8 Kategorien – **ohne `trauer` und `blumenboxen`**), „Auf Bestellung“
(4 Produkte), Saison (3 Produkte + `/blumen/advent`), Editorial (`/ueber-uns`), FAQ-Teaser (`/faq`).

### 1.3 Seitentypen und ihre ausgehenden Links

| Seitentyp | Datei | Kontext-Links heute | Fehlt |
|---|---|---|---|
| Shop/Kategorie | `src/components/shop/shop-page.tsx` | Kategorie-Leiste (12 Kategorien), alle Produkte (keine Paginierung; live 71 Produkt-Links auf `/blumen`) | Link zu passenden Themenseiten, Kategorie ↔ Anlass (`/blumen/trauer` ↔ `/anlaesse/trauer`) |
| Anlass | `src/app/[locale]/(shop)/anlaesse/[slug]/page.tsx` | Produkt-Listing, 3 FAQs, `/faq` | Themenseiten zum Anlass (z. B. `/blumen-zum-geburtstag` von `/anlaesse/geburtstag`), passende Kategorie |
| Produkt (PDP) | `src/app/[locale]/(shop)/produkt/[slug]/page.tsx` | Breadcrumb (Shop › Kategorie), `/lieferung`, `/anfrage`, 4 „Das könnte auch gefallen“ (`pickRelated`, `src/components/product/related.tsx`) | Anlässe des Produkts, andere Farben derselben Linie, Lieferoptionen (Same-Day-/Wochenend-/Trauer-Themenseite) |
| Themenseite DE/fremdspr. | `src/app/[locale]/(shop)/[slug]/page.tsx` | 8 Produkte, „Alle ansehen“ (Kategorie/Anlass/Shop), FAQ, `/faq`, „Weitere Anlässe & Themen“ (`relatedLandingPages`, `src/lib/landing-links.ts`) | Breadcrumb-Elternseite, Link zum Lieferungs-Hub der Sprache |
| Lieferung | `src/app/[locale]/(shop)/lieferung/page.tsx` | `/faq` | Same-Day-, Wochenend-, Abend-, Gratis-Lieferung-Themenseiten |
| FAQ, Über uns, Firmenkunden | jeweilige `page.tsx` | Kontakt/Shop/Anfrage | (bewusst schlank lassen) |

In-Content-Links (Markdown in `content/*.json`): 37 in `landing-pages.json`, **0** in
`landing-pages-en.json`, `faqs.json`, `pages.json`, `occasions.json`, `categories.json`, `products.json`.

### 1.4 Klicktiefe ab Startseite (gemessen)

Modell aus dem Code, gegengeprüft mit den Live-Links von `/`, `/en`, `/blumen`, `/blumen/rosen`,
`/anlaesse`, `/anlaesse/geburtstag`, `/produkt/red-passion`, `/produkt/trauerkranz-weiss`,
`/lieferung`, `/faq`, `/ueber-uns`, `/firmenkunden`, `/blumenversand-wien`,
`/en/same-day-flower-delivery-vienna` (alle 200).

| Ziel | Tiefe heute |
|---|---|
| `/blumen`, `/anlaesse`, 8 von 9 Anlässen, 10 Kategorien, 14 Produkte, Service-Seiten | 1 |
| übrige Produkte (über `/blumen`), `/blumen/trauer`, `/blumen/blumenboxen`, `/anlaesse/einfach-so` | 2 |
| **41 deutsche Themenseiten** (u. a. `/blumenversand-wien`, `/blumen-heute-liefern-wien`, `/blumen-am-wochenende-liefern`, `/rosen-liefern`, `/blumen-zum-geburtstag`) | **nicht erreichbar** – keine Seite außerhalb der Themenseiten verlinkt sie; nur Sitemap |
| **234 fremdsprachige Themenseiten** (u. a. `/en/send-flowers-vienna`, `/en/same-day-flower-delivery-vienna`, `/en/flowers-for-hotel-guests-vienna`, `/en/funeral-flowers-vienna`) | **nicht erreichbar und nicht in der Sitemap** (live: 0 von 234; `src/app/sitemap.ts:40,78` lädt nur DE) |

Die Themenseiten bilden pro Sprache eine **Insel**: `relatedLandingPages` verknüpft sie untereinander
(DE: 8 Links, jede Seite ≥ 1 eingehender Link – Test in `tests/unit/landing-pages.test.ts`), aber es
führt kein Weg hinein. Fremdsprachige Seiten fallen alle in die Restgruppe „weitere“ (die Gruppen in
`LANDING_GROUPS` kennen nur deutsche Slugs) und bekommen deshalb nur 5–6 Links in einer festen
Ringfolge; die Same-Day-Seite `/en/same-day-flower-delivery-vienna` verlinkt z. B. nicht den
EN-Hub `/en/send-flowers-vienna`.

Das passt zu Search Console (540 „gefunden – zurzeit nicht indexiert“) – **Hypothese**, die Daten
haben keine Seiten-Dimension. Prüfen: Search Console → Seiten → „Gefunden – zurzeit nicht indexiert“
→ Beispiel-URLs; wenn dort Themenseiten stehen, ist interne Verlinkung die Ursache Nr. 1.

### 1.5 Prioritätsseiten: Status

| Thema | DE-URL | EN-URL | Status heute |
|---|---|---|---|
| Blumenversand/Blumenlieferung Wien | `/blumenversand-wien` (+ Startseite) | `/en/send-flowers-vienna` (+ `/en`) | Hub-Seiten verwaist |
| Same Day / Express | `/blumen-heute-liefern-wien` | `/en/same-day-flower-delivery-vienna` | verwaist; Header-Quick-Link zeigt auf `noindex`-Filter |
| Sonntag | `/blumen-am-wochenende-liefern` | – (Abschnitt auf Same-Day-Seite, siehe KEYWORD-MAPPING) | verwaist |
| Rosen | `/rosen-liefern` + `/blumen/rosen` | `/en/roses-delivery-vienna` + `/en/flowers/rosen` | Kategorie Tiefe 1, Themenseiten verwaist; Kategorie und Themenseite verlinken sich nicht gegenseitig (Kategorie → Themenseite fehlt) |
| Geburtstag | `/blumen-zum-geburtstag` + `/anlaesse/geburtstag` | `/en/occasions/geburtstag` | Anlass Tiefe 1; DE-Themenseite verwaist; Anlass → Themenseite fehlt |
| Krankenhaus | – (**neu nötig**, siehe KEYWORD-MAPPING) | – | `/anlaesse/gute-besserung` Tiefe 1 |
| Hotel | – | `/en/flowers-for-hotel-guests-vienna` | verwaist |
| Trauer (hoher Warenkorb) | `/anlaesse/trauer` + `/blumen/trauer` | `/en/funeral-flowers-vienna` | `/blumen/trauer` erst Tiefe 2, EN-Themenseite verwaist |

### 1.6 Kontext-Module: vorhanden?

| Modul | Vorhanden? | Wo / Befund |
|---|---|---|
| „Passende Blumen für diesen Anlass“ | teilweise | Anlass- und Themenseiten zeigen Produkt-Raster. Auf der PDP fehlen die Anlässe des Produkts als Links. |
| „Beliebte Alternativen“ / „Ähnliche Sträuße“ | ja, einfach | PDP „Das könnte auch gefallen“ (4 Produkte, `pickRelated`). Simulation über alle 56 sofort bestellbaren Produkte: `rosalie` bekommt 21 eingehende Empfehlungen, `blaueliebe` 16 – `klassiker-der-liebe` und `trauerkranz-rot` **0** (gleicher Tie-Breaker `sortOrder` überall). |
| „In anderen Farben“ | nein | Datenlage gut: Linien `trauerbukett-*` (6), `trauerkranz-*` (5), `*-bouquet` (gelb/weiss/blue/pink/orange/rosa = 6), `*-anthurien-im-topf` (3), `weihnachtskranz-*` (3). `tulpenstrauss` und `adventskraenze` haben Farbwahl im Produkt (`colorOptions`) → dort kein Modul. |
| „Nach Budget“ | nur als Filter | Filter `?preis=…` (alle `noindex`), Kategorie `/blumen/unter-40` und Themenseite `/guenstige-blumen-wien` (verwaist). Preisverteilung aktiv/bepreist: 25 < 40 €, 24 40–60 €, 13 60–90 €, 11 ≥ 90 €. |
| „Passende Lieferoptionen“ | nein | PDP verlinkt nur `/lieferung`; 56 Produkte sind `sameDayCapable`, die Same-Day-Themenseite wird nirgends verlinkt. |

### 1.7 Sprachversionen

Interne Links bleiben in der Sprache (OK, `src/components/ui/link.tsx` lokalisiert jede `href`).
Kategorie-/Anlass-/Produkt-Slugs sind sprachübergreifend gleich; Themenseiten haben pro Sprache
eigene Slugs, aber dieselbe Grundstruktur – die ersten sechs Seiten jeder Sprache sind fast immer
*Lieferung-Hub, aus dem Ausland, Florist, Same Day, Rosen, Trauer* (Tabelle in Abschnitt 3.2).
Sprachumschalter nicht crawlbar (INTERNATIONAL.md I-7).

### 1.8 Externe Link-Equity: Weiterleitung der Altdomain

254 der 257 externen Links kommen von bloomery.at. Live: `https://bloomery.at/blumen/rosen` → 308
`https://blumora.at/de/blumen/rosen` → 308 `https://blumora.at/blumen/rosen` (**zwei Hops**; ebenso
`/`, `/produkt/…`, `/blumenversand-wien`). Ursache: Der Locale-Proxy (`src/proxy.ts`) schreibt intern
auf `/de/…` um, bevor die Host-Weiterleitung in `next.config.ts:72-77` greift; `:path` enthält dann
`de/…`. Englische Pfade (`/en`) gehen in einem Hop.
**Stand 2026-12-05:** im Repo behoben – `src/proxy.ts` leitet die Altdomain vor dem Umschreiben mit einem
301 direkt auf die kanonische URL (`src/lib/legacy-host.ts`, Test `tests/unit/legacy-host.test.ts`).

---

## 2. Zielbild

- **Tiefe 1** (Startseite jeder Sprache): Lieferung-Hub, Same Day, Sonntag/Wochenende (DE), Rosen,
  Geburtstag (DE) bzw. aus dem Ausland/Trauer/Hotel (EN …), plus 1 Saison-Platz.
- **Tiefe ≤ 2**: alle Prioritätsseiten, alle Kategorien, alle Produkte; Themenseiten, die zu einem
  Anlass/einer Kategorie gehören (über Anlass-/Kategorieseiten).
- **Tiefe ≤ 3**: jede Themenseite jeder Sprache.
- Jedes sofort bestellbare Produkt hat ≥ 1 eingehenden Produkt-zu-Produkt-Link.

Simulation (Python-Nachbau von `relatedLandingPages`, nur Startseiten-Modul + bestehende
„Weitere Themen“-Links, ohne Anlass-/Kategorie-Module): DE 6 Seiten Tiefe 1, 16 Tiefe 2, 16 Tiefe 3,
3 Tiefe 4 (`blumen-zu-weihnachten`, `weihnachtsfeier-blumen`, `silvester-neujahr-blumen` – genau die
Dezember-Seiten → deshalb Saison-Platz und Anlass-/Kategorie-Module). Alle 24 anderen Sprachen:
alle Seiten Tiefe ≤ 3 (6 Seiten Tiefe 1).

---

## 3. Das System

### 3.1 Bausteine

```
content (über cms.ts / content.ts)        pure Funktionen (kein I/O)            Server-Komponenten
-----------------------------------        -------------------------------      ----------------------------
getLandingPages(locale)  ─────────┐        src/lib/internal-links.ts             src/components/links/link-list.tsx
getAllProducts()          ────────┼──────▶  homeTopicLinks()                ──▶   <LinkList> (eine Optik für alle)
getOccasions/Categories() ────────┤         landingLinksForOccasion()             src/components/home/topic-links.tsx
getSettings()             ────────┘         landingLinksForCategory()             src/components/product/color-siblings.tsx
                                            deliveryOptionLinks()                 src/components/product/context-links.tsx
src/lib/landing-topics.ts (Code-Tabelle)    colorSiblings()  productOccasionLinks()
                                            pickRelated() (verbessert)
```

Alle Funktionen bekommen fertige Daten (Seiten, Produkte, `today` als `YYYY-MM-DD`) und liefern
`LinkItem[] = { href: string /* deutscher Pfad wie routes.* */, label: string, key: string }`.
`href` wird wie überall erst in `<Link>` lokalisiert. Keine Funktion erfindet Seiten: jede Ausgabe
stammt aus `getLandingPages(locale)`, Produkten, Anlässen oder Kategorien, die es gibt.

### 3.2 `src/lib/landing-topics.ts` – Themen-Tabelle (Code, keine Content-Migration)

Ordnet Themenseiten pro Sprache einem Thema zu. Code statt Content-Feld, weil (a) keine
Postgres-Migration nötig ist, (b) Tippfehler per Test gegen `content/landing-pages*.json` auffallen,
(c) dieselbe Tabelle die hreflang-Gruppen aus INTERNATIONAL.md I-1 liefern kann
(**statt** des dort vorgeschlagenen Felds `group` + Migration `2026-12-05-seo-landing-groups` –
nur eines von beiden umsetzen; der Name `group` kollidiert außerdem mit `LANDING_GROUPS`).
Seiten, die im Admin neu angelegt werden und nicht in der Tabelle stehen, funktionieren weiter
(Gruppe „weitere“), bekommen aber keine Themen-Links, bis sie eingetragen sind.

```ts
export type LandingTopic =
  | "delivery" | "same-day" | "weekend" | "evening" | "from-abroad" | "florist" | "roses"
  | "funeral" | "birthday" | "hotel" | "hospital" | "corporate" | "budget"
  | "valentines" | "mothers-day" | "advent" | "nikolo" | "christmas" | "new-year";
export type TopicKind = "delivery" | "product" | "occasion" | "business";

export const LANDING_TOPICS: Record<LandingTopic, {
  kind: TopicKind;
  slugs: Partial<Record<Locale, string>>;
  /** Saisonfenster (inklusive, MM-DD; Jahreswechsel erlaubt). Ohne = ganzjährig. */
  season?: { from: string; to: string };
  /** Wenn eine Sprache keine Themenseite hat: Shop-Hub stattdessen (Anker = übersetzter Name). */
  fallback?: { type: "occasion" | "category"; slug: string };
}>;
export function topicOf(locale: Locale, slug: string): LandingTopic | null;
export function inSeason(topic: LandingTopic, today: string): boolean;
```

Kern-Zuordnung aus den Repo-Daten (Index in der jeweiligen Datei in Klammern):

| Sprache | delivery (0) | same-day (3) | from-abroad (1) | florist (2) | roses (4) | funeral (5) |
|---|---|---|---|---|---|---|
| de | `blumenversand-wien` | `blumen-heute-liefern-wien` | – | – | `rosen-liefern` | – (Fallback `anlaesse/trauer`) |
| en | `send-flowers-vienna` | `same-day-flower-delivery-vienna` | `send-flowers-from-abroad` | `florist-vienna` | `roses-delivery-vienna` | `funeral-flowers-vienna` |
| fr | `livraison-fleurs-vienne` | `livraison-fleurs-jour-meme-vienne` | `envoyer-fleurs-vienne` | `fleuriste-vienne` | `livraison-roses-vienne` | `fleurs-deuil-vienne` |
| tr | `viyanaya-cicek-gonder` | `viyana-ayni-gun-cicek-teslimati` | `turkiyeden-viyanaya-cicek-gonder` | `viyana-cicekci` | `viyana-gul-gonder` | `viyana-cenaze-cicegi` |
| ru | `dostavka-cvetov-vena` | `dostavka-cvetov-v-den-zakaza` | `cvety-v-venu-iz-za-rubezha` | `cvetochnyj-magazin-vena` | `dostavka-roz-vena` | `cvety-i-venki-na-pohorony` |
| uk | `dostavka-kvitiv-viden` | `dostavka-kvitiv-u-den-zamovlennia` | `kvity-z-ukrainy-do-vidnia` | `kvitkova-kramnytsia-viden` | `dostavka-troiand-viden` | `kvity-na-pokhoron-viden` |
| pl | `dostawa-kwiatow-wieden` | `dostawa-tego-samego-dnia-wieden` | `kwiaty-z-polski-do-wiednia` | `kwiaciarnia-wieden` | `roze-z-dostawa-wieden` | `kwiaty-na-pogrzeb-wieden` |
| ro | `livrare-flori-viena` | `livrare-flori-aceeasi-zi-viena` | `flori-din-romania-la-viena` | `florarie-viena` | `livrare-trandafiri-viena` | `flori-coroane-funerare-viena` |
| hu | `viragkuldes-becs` | `aznapi-viragkuldes-becs` | `viragkuldes-magyarorszagrol-becsbe` | `viragbolt-becs` | `rozsa-kuldes-becs` | `temetesi-virag-koszoru-becs` |
| bks | `dostava-cvijeca-bec` | `dostava-cvijeca-isti-dan` | `slanje-cvijeca-u-bec` | `cvjecara-bec` | `dostava-ruza-bec` | `vijenci-za-sahranu-bec` |
| bg | `dostavka-na-tsvetya-viena` | `dostavka-v-sashtiya-den-viena` | `tsvetya-ot-balgariya-do-viena` | `tsvetarski-magazin-viena` | `dostavka-na-rozi-viena` | `tsvetya-i-ventsi-za-pogrebenie` |
| ar | `tawsil-ward-vienna` | `tawsil-ward-nafs-alyawm` | `irsal-ward-ila-vienna` | `mahal-ward-vienna` | `ward-ahmar-vienna` | `ward-taziya-vienna` |
| fa | `ersal-gol-dar-vien` | `ersal-gol-haman-ruz-vien` | `ersal-gol-be-vien-az-kharej` | `gol-forushi-vien` | `ersal-roz-dar-vien` | `gol-va-taj-gol-tarhim-vien` |
| sk | `dorucenie-kvetov-viden` | `kvety-v-ten-isty-den` | `kvety-zo-slovenska-do-viedne` | `kvetinarstvo-viden` | `dorucenie-ruzi-viden` | `smutocne-kvety-a-vence` |
| it | `consegna-fiori-vienna` | `consegna-fiori-in-giornata-vienna` | `inviare-fiori-a-vienna` | `fiorista-vienna` | `consegna-rose-vienna` | `fiori-funebri-vienna` |
| es | `enviar-flores-viena` | `flores-en-el-dia-viena` | `enviar-flores-desde-espana-latinoamerica` | `floristeria-viena` | `enviar-rosas-viena` | `flores-funebres-viena` |
| ce | `venakh-zezagash-dakhachor` | `tsu-diynakh-zezagash-dakhachor` | `nokhchiychura-vene-zezagash` | `venakh-zezagiyn-tuka` | `rozanash-dakhachor-venakh` | – |
| sq | `dergo-lule-ne-vjene` | `lule-sot-ne-vjene` | `lule-ne-vjene-nga-shqiperia-kosova` | `florist-ne-vjene` | `trendafila-ne-vjene` | `lule-mortore-vjene` |
| sv | `skicka-blommor-till-wien` | `blommor-samma-dag-wien` | `skicka-blommor-fran-sverige` | `florist-i-wien` | `skicka-rosor-wien` | `begravningsblommor-wien` |
| no | `send-blomster-til-wien` | `blomster-levert-i-dag-wien` | `send-blomster-fra-norge-til-wien` | `blomsterbutikk-i-wien` | `send-roser-i-wien` | `begravelsesblomster-wien` |
| da | `send-blomster-til-wien` | `blomster-levering-i-dag-wien` | `send-blomster-fra-danmark-til-wien` | `blomsterhandler-wien` | `roser-levering-wien` | `begravelsesblomster-wien` |
| fi | `laheta-kukkia-wieniin` | `kukat-samana-paivana-wien` | `kukat-suomesta-wieniin` | `kukkakauppa-wien` | `ruusut-wien` | `hautajaiskukat-wien` |
| nl | `bloemen-versturen-wenen` | `bloemen-vandaag-bezorgd-wenen` | `bloemen-vanuit-nederland-en-belgie` | `bloemist-wenen` | `rozen-bezorgen-wenen` | `rouwbloemen-wenen` |
| cs | `rozvoz-kvetin-viden` | `kvetiny-jeste-dnes-viden` | `kvetiny-z-ceska-do-vidne` | `kvetinarstvi-viden` | `doruceni-ruzi-viden` | `smutecni-kytice-a-vence-viden` |
| sl | `dostava-roz-dunaj` | `dostava-roz-isti-dan` | `roze-iz-slovenije-na-dunaj` | `cvetlicarna-dunaj` | `dostava-vrtnic-dunaj` | `zalni-venci-in-cvetje` |

Weitere Themen (nur wo eine Seite existiert):
`weekend` de `blumen-am-wochenende-liefern` (Fallback in anderen Sprachen: kein Link, Same-Day-Seite
deckt Sonntag ab); `evening` de `blumen-am-abend-liefern`; `birthday` de `blumen-zum-geburtstag`
(Fallback `occasion: geburtstag`); `hotel` en `flowers-for-hotel-guests-vienna`; `hospital` – noch
keine Seite (Fallback `occasion: gute-besserung`; nach Anlage der DE/EN-Seite eintragen);
`corporate` de `blumen-ins-buero-liefern`, en `corporate-flowers-vienna`; `budget` de
`guenstige-blumen-wien` (Fallback `category: unter-40`); saisonal z. B. `valentines` (01-20 – 02-14)
de `valentinstag-blumen-wien`, en `valentines-day-flowers-vienna`, fr `saint-valentin-vienne` …;
`mothers-day` (04-15 – 05-10) de `muttertag-blumen-wien`, en `mothers-day-flowers-vienna` …;
`advent` (11-10 – 12-24) de `adventskranz-liefern-wien`; `nikolo` (11-20 – 12-06) de `nikolo-blumen`;
`christmas` (12-01 – 12-24) de `blumen-zu-weihnachten`; `new-year` (12-15 – 12-31) de
`silvester-neujahr-blumen`. Saisonfenster sind Kalender-Annahmen, keine Firmenfakten; Muttertag
(AT: 2. Sonntag im Mai) und Ostern sind variabel – Fenster großzügig wählen oder Datum berechnen.

Für deutsche Seiten ohne Eintrag bestimmt `LANDING_GROUPS` (`src/lib/landing-links.ts`) die Art:
`anlaesse` → occasion, `fuer-wen` → occasion, `firmen` → business, `lieferung` → delivery.
Für fremdsprachige Seiten ohne Eintrag: occasion.

### 3.3 Funktionen in `src/lib/internal-links.ts` (pure)

1. **`homeTopicLinks(pages, locale, today, max = 6)`** – Reihenfolge je Sprache als Konstante:
   DE `delivery, same-day, weekend, roses, birthday, budget`; EN `delivery, same-day, from-abroad,
   roses, funeral, hotel`; übrige `delivery, same-day, from-abroad, roses, funeral, florist`.
   Ein **Saison-Platz** zuerst: das erste Thema mit `inSeason(topic, today)` und existierender Seite
   ersetzt das letzte Element (heute, 2026-12-05: DE `blumen-zu-weihnachten`). Anker = `page.title`
   (DE „Blumenversand Wien“, „Blumen heute liefern“, „Blumen am Wochenende liefern“ …; EN
   „Send flowers to Vienna“, „Same-day flower delivery“ …). Nur existierende Seiten, keine Duplikate.
2. **`landingLinksForOccasion(pages, occasionSlug, locale, today, max = 4)`** – Rückwärts-Index über
   `page.productFilter.occasions`: Kandidaten = Seiten, deren Filter den Anlass enthält und deren Art
   *occasion/business/product* ist (keine Liefer-Seiten wie „Gratis Blumenlieferung“), Saisonseiten
   nur im Fenster. Rang: weniger Anlässe im Filter, ohne Farb-/Kategorie-Einschränkung zuerst;
   Gleichstand → Reihenfolge in `pages`. Ergänzt um `topic.fallback`-Treffer (z. B. Trauer →
   Themenseite `funeral` der Sprache). Erwartung DE: `geburtstag` → `blumen-zum-geburtstag`,
   `blumen-fuer-die-schwester`, `mitarbeitergeschenke-blumen`; `liebe` → `valentinstag-blumen-wien`
   (ab 20.01.); `jahrestag` → `blumen-fuer-die-ehefrau`, `blumen-am-abend-liefern` (delivery-Art →
   nur, wenn man Abend als Produkt-Thema zulässt; Entscheidung im Test festhalten). EN: `trauer` →
   `funeral-flowers-vienna`, `danke` → `corporate-flowers-vienna`.
3. **`landingLinksForCategory(pages, categorySlug, locale, today, max = 4)`** – gleich über
   `productFilter.category`. DE: `rosen` → `rosen-liefern`, `blumen-fuer-die-freundin`,
   `blumen-fuer-den-chef`; `unter-40` → `guenstige-blumen-wien`, `blumen-fuer-die-lehrerin`
   (+ `nikolo-blumen` nur bis 06.12.); `pflanzen` → `blumen-ins-buero-liefern`, `blumen-fuer-maenner`;
   `advent` → `adventskranz-liefern-wien`. EN: `rosen` → `roses-delivery-vienna`, `trauer` →
   `funeral-flowers-vienna`.
4. **`dominantCategoryLink(products, occasionSlug, categories)`** – wenn ≥ 80 % der aktiven Produkte
   eines Anlasses in einer Kategorie liegen, Link Anlass → Kategorie (heute nur `trauer`: 11/11 →
   `/anlaesse/trauer` ↔ `/blumen/trauer`). Umgekehrt Kategorie → Anlass analog.
5. **`productOccasionLinks(product, occasions)`** – die Anlässe des Produkts (in `occasions`-
   Reihenfolge, max 4) → `routes.occasion(slug)`, Anker = übersetzter Anlassname.
6. **`colorSiblings(products, product)`** – Produktlinie über den Slug-Stamm: Slug in Tokens, Farb-/
   Größen-Tokens entfernen (`COLOR_OPTIONS`-Werte aus `src/lib/catalog.ts` + `rote`, `pink`, `red`,
   `blue`, `pastell`, `bunt`, `gold`, `weinrot`, `schwarz`, `xxl`), Stamm ≥ 5 Zeichen; Familie =
   gleicher Stamm, 2–8 Mitglieder, aktiv, nicht `requestOnly` (außer das Produkt selbst ist
   `requestOnly`), ohne das Produkt selbst; leer, wenn `product.colorOptions?.length`. Erwartung:
   `trauerbukett-rot` → 5, `trauerkranz-weiss` → 4, `gelb-bouquet` → 5, `rote-anthurien-im-topf` → 2,
   `weihnachtskranz-rot` → 2, `red-passion` → 0 (`pink-passion` ist „Auf Bestellung“),
   `tulpenstrauss` → 0.
7. **`deliveryOptionLinks({ product?, pages, locale, settings })`** – max 4:
   Same-Day-Themenseite, wenn `settings.sameDayEnabled` und (kein Produkt oder
   `product.sameDayCapable`); `weekend` (DE); bei `product.category === "trauer"` oder Anlass
   `trauer` → `funeral` der Sprache; bei Anlass `gute-besserung` → `hospital` (sobald vorhanden);
   EN zusätzlich `hotel`; immer `routes.delivery`. Anker = Seitentitel bzw. vorhandener Key
   `m.layout.nav.delivery`. **Keine** Lieferversprechen im Ankertext erzeugen – nur Seitentitel.
8. **`pickRelated` verbessern** (`src/components/product/related.tsx` → Logik nach
   `src/lib/internal-links.ts` verschieben, Komponente bleibt): Tie-Breaker statt `sortOrder` ein
   stabiler Hash aus `product.slug + candidate.slug` (z. B. FNV-1a), Geschwister aus `colorSiblings`
   ausschließen (eigenes Modul). Ziel: jedes sofort bestellbare Produkt ≥ 1 eingehende Empfehlung.
9. Optional (P3) **`cheaperAlternatives(products, product, max = 4)`** – „Ähnlich, aber günstiger“:
   gleiche Kategorie oder ≥ 1 gemeinsamer Anlass, `lowestPrice` < Produktpreis, nur wenn Produkt
   ≥ 60 €. Links auf indexierbare Produktseiten statt auf `?preis=`-Filter (die sind `noindex`).

### 3.4 Komponenten und Platzierung

| Ort | Komponente (neu) | Inhalt | Platz |
|---|---|---|---|
| Startseite jeder Sprache | `src/components/home/topic-links.tsx` (Server) | `homeTopicLinks` (6) | nach `<OccasionGrid>` in `src/app/[locale]/(shop)/page.tsx` (Produkte bleiben oben) |
| Anlassseite | `src/components/links/related-topics.tsx` | `landingLinksForOccasion` + `dominantCategoryLink` (max 4) | zwischen Produkt-Listing und FAQ in `anlaesse/[slug]/page.tsx` |
| Kategorieseite | dieselbe Komponente | `landingLinksForCategory` + Kategorie → Anlass (max 4) | unter dem Listing in `src/components/shop/shop-page.tsx` (nicht auf `/blumen` „alle“) |
| PDP | `src/components/product/color-siblings.tsx` | `colorSiblings` als kleine Bild-Kacheln (Name + Bild, max 6) | direkt unter `<ProductHero>` bzw. über `<ProductDetails>` |
| PDP | `src/components/product/context-links.tsx` | „Passt zu diesen Anlässen“ (Chips, `productOccasionLinks`) + „Passende Lieferoptionen“ (`deliveryOptionLinks`) | in/unter `<ProductDetails>` neben dem bestehenden `/lieferung`-Link |
| Themenseite | bestehendes „Weitere Anlässe & Themen“ | + Link zum Lieferung-Hub und zur Same-Day-Seite der Sprache, wenn nicht schon enthalten; fremdsprachige Seiten über `topicOf` in Gruppen sortieren (delivery/product/occasion), damit Hub ↔ Same-Day ↔ Rosen ↔ Trauer sich gegenseitig verlinken | `relatedLandingPages` in `src/lib/landing-links.ts` um `locale` erweitern |
| Themenseite | Breadcrumb | Elternseite nach Art: delivery → `/lieferung`, occasion mit genau einem Anlass im Filter → `/anlaesse/{slug}`, product mit Kategorie → `/blumen/{slug}` | `[slug]/page.tsx` (sichtbar + `breadcrumbLd`) |
| `/lieferung` | `related-topics.tsx` | `deliveryOptionLinks()` ohne Produkt + DE `evening`, `budget` | nach den Zonen-/Gebührentabellen in `lieferung/page.tsx` |
| Footer | – | **nichts Neues** | – |
| Header-Quick-Link „Heute lieferbar“ | – | `href` auf Same-Day-Themenseite der Sprache, sonst wie heute | `src/components/layout/site-shell.tsx` übergibt die Ziel-URL an `Header` |

Optik: dieselbe Liste wie „Weitere Anlässe & Themen“ (`[slug]/page.tsx:150-166`) als gemeinsame
Komponente `src/components/links/link-list.tsx` (`<nav aria-labelledby>`, `<ul>`, `min-h-12`
Touch-Ziele, lucide `ArrowRight`). Keine Emoji, ruhig, `eyebrow` + `display-3`.

### 3.5 Texte (i18n)

Wiederverwenden: `m.content.landing.relatedEyebrow` („Mehr entdecken“), `m.content.landing.relatedTitle`
(„Weitere Anlässe & Themen“), `m.product.related.*`, `m.layout.nav.delivery`, Anlass-/Kategorie-/
Produktnamen aus `getOccasions()/getCategories()/getAllProducts()` (schon übersetzt).
Neu (de + alle 24 anderen Sprachen in `src/i18n/messages/*/`; `tests/unit/i18n-translations.test.ts`
verlangt jeden Key in jeder Live-Sprache):

| Key | DE | EN |
|---|---|---|
| `home.topics.title` | „Beliebte Themen“ | „Popular topics“ |
| `product.links.colors` | „In anderen Farben“ | „In other colours“ |
| `product.links.occasions` | „Passt zu diesen Anlässen“ | „A good fit for“ |
| `product.links.delivery` | „Passende Lieferoptionen“ | „Delivery options“ |
| `shop.links.topics` | „Passende Themen“ | „Related topics“ |

Nur diese fünf. Kein Keyword im UI-Label erzwingen; die Ankertexte tragen die Relevanz.

### 3.6 Caching

Startseite hat `revalidate = 300` → Saison-Platz aktualisiert sich. Anlass-/Kategorieseiten sind durch
`searchParams` dynamisch. Themenseiten werden über `generateStaticParams` gebaut: dort **keine**
datumsabhängige Auswahl, oder `export const revalidate = 86400` setzen.

---

## 4. Tests

`tests/unit/internal-links.test.ts` (neu; liest `content/*.json` wie `landing-pages.test.ts`):

1. **Tabelle stimmt mit Content überein:** jeder Slug in `LANDING_TOPICS` existiert in
   `content/landing-pages.json` bzw. `landing-pages-{locale}.json`; kein Slug zwei Themen zugeordnet;
   jede Live-Sprache hat `delivery` und `same-day`.
2. **Startseite:** `homeTopicLinks` liefert für jede Live-Sprache 4–6 Links, nur existierende Seiten,
   keine Duplikate, enthält `delivery` + `same-day`; mit `today = "2026-12-05"` enthält DE
   `/blumen-zu-weihnachten`, mit `"2026-07-01"` nicht; EN enthält `/send-flowers-vienna`.
3. **Erreichbarkeit (Graph-Test):** Graph aus Startseiten-Modul + `relatedLandingPages` +
   `landingLinksForOccasion/Category` (Startseite verlinkt alle Anlässe/Kategorien aus
   `homepage.json`) → jede Themenseite jeder Sprache hat Tiefe ≤ 3, Prioritätsthemen
   (`delivery, same-day, weekend, roses, birthday, hotel, funeral`) Tiefe 1, wo vorhanden.
4. **Anlass/Kategorie:** keine delivery-Seiten, keine Saisonseite außerhalb des Fensters,
   deterministisch (zweimal aufrufen → gleiches Ergebnis), max 4; die Erwartungen aus 3.3.
5. **`colorSiblings`:** Erwartungen aus 3.3 (inkl. leer bei `colorOptions` und bei `requestOnly`-Mix).
6. **`deliveryOptionLinks`:** `sameDayEnabled: false` → keine Same-Day-Seite; Trauerprodukt EN →
   `/funeral-flowers-vienna`; DE-Trauerprodukt → kein `funeral`-Link (Fallback nur, wenn definiert);
   immer `/lieferung`.
7. **`pickRelated`:** jedes aktive, nicht `requestOnly`-Produkt bekommt ≥ 1 eingehende Empfehlung;
   nie das Produkt selbst; nie `requestOnly`.
8. **Bestehende Tests** in `tests/unit/landing-pages.test.ts` grün halten (DE weiterhin 8 Links).

E2E (Playwright, eigener Schritt, nicht in der Analyse ausführen): `tests/e2e/home.spec.ts` –
`/` hat Link `href="/blumenversand-wien"`, `/en` hat `href="/en/send-flowers-vienna"`;
`tests/e2e/product.spec.ts` – `/produkt/trauerbukett-rot` zeigt „In anderen Farben“ mit 5 Links;
a11y-Suite (`tests/e2e/a11y`) für Startseite, PDP und Anlassseite.

---

## 5. Reihenfolge

1. **Sitemap** um fremdsprachige Themenseiten ergänzen (INTERNATIONAL.md I-1 Punkt 1 – dort beschrieben).
2. `landing-topics.ts` + `internal-links.ts` + Tests (ohne UI).
3. Startseiten-Modul (größter Hebel: 275 verwaiste Seiten → 150 auf Tiefe 1, Rest ≤ 3).
4. Anlass-/Kategorie-Module, Themenseiten-Breadcrumb, Hub-Link auf Themenseiten.
5. PDP: Anlässe, Lieferoptionen, In anderen Farben, `pickRelated`-Tie-Breaker.
6. `/lieferung`-Modul, Header-Quick-Link.
7. hreflang für Themenseiten aus derselben Tabelle (INTERNATIONAL.md I-1 Punkt 3).
8. Altdomain-Weiterleitung auf einen Hop (Abschnitt 1.8).

Messen (extern): Search Console → Seiten (Anzahl „Gefunden – zurzeit nicht indexiert“), Leistung
pro Seite für `/blumenversand-wien`, `/blumen-heute-liefern-wien`, `/en/send-flowers-vienna`,
`/en/same-day-flower-delivery-vienna`; Umami: Klicks auf die neuen Module (bestehende Klick-Analyse
in `src/components/analytics/click-tracking.tsx` prüfen, ob `data-*`-Attribute reichen).

## 6. Offene Punkte (extern / Inhaber)

- Krankenhaus-Themenseite (DE + EN) und DE-Hotel-Seite fehlen (KEYWORD-MAPPING) – Inhalte zu
  Abgabe auf Station/Empfang beim Inhaber erfragen ([…]); erst dann `hospital`/`hotel` in der Tabelle
  eintragen.
- Welche URL heute für „blumenversand wien“ Impressionen bekommt (Startseite oder
  `/blumenversand-wien`): Search Console → Leistung → Seiten × Suchanfrage.
- Ob die 254 bloomery.at-Links auf Unterseiten zeigen (Search Console → Links → Externe Links →
  Top-Zielseiten), um Weiterleitungsziele zu priorisieren.

## 7. Umsetzungsstand (2026-12-05)

Umgesetzt (Code, keine Content-Migration nötig – nur Links, keine Inhaltsänderung):

- `src/lib/landing-topics.ts` – Themen-Tabelle. Sprachübergreifende Themen kommen aus der
  hreflang-Tabelle `src/lib/landing-hreflang.ts` (eine Slug-Liste, nicht zwei); dazu deutsche
  Themen (Wochenende, Abend, Geburtstag, Budget, Büro) und Saisonfenster (Kalender-Annahmen).
  Krankenhaus und Hotel (DE/EN) sind eingetragen, seit es die Seiten gibt.
- `src/lib/internal-links.ts` – `homeTopicLinks` (mit Saison-Platz), `deliveryPageLinks`,
  `landingLinksForOccasion/Category`, `occasionCategoryPairs` (heute nur trauer ↔ trauer),
  `landingParent`, `productOccasionLinks`, `deliveryOptionLinks`, `colorSiblings`, `pickRelated`
  (Hash-Tie-Breaker, vierter Platz deckt Produkte ohne eingehende Empfehlung ab).
- `relatedLandingPages(pages, slug, count, locale)` – fremdsprachig nach Art gruppiert, Hub und
  Same-Day immer dabei; Deutsch unverändert.
- Komponenten: `src/components/links/link-list.tsx` (eine Optik), `related-topics.tsx`
  (Anlass- und Kategorieseiten), `src/components/home/topic-links.tsx` (Startseite, `/lieferung`),
  `src/components/product/context-links.tsx` und `color-siblings.tsx` (PDP), Breadcrumb-Eltern auf
  Themenseiten (sichtbar + BreadcrumbList).
- Alle Module verlinken nur Themenseiten und Listen, die das Indexierbarkeits-Gate bestehen.
- Neue Texte: nur `product.links.{occasions, delivery, colors}` (25 Sprachen); Überschriften der
  übrigen Module nutzen `content.landing.relatedEyebrow/relatedTitle`.

Nicht umgesetzt: Header-Quick-Link „Heute lieferbar“ auf die Same-Day-Seite (Mega-Menü wird erst
bei Hover gerendert, der Link steht also gar nicht im HTML – geringer Nutzen), serverseitiges
Rendern des Mega-Menüs (braucht a11y-Lauf), `cheaperAlternatives` (P3), Altdomain (war schon
umgesetzt, `src/lib/legacy-host.ts`).

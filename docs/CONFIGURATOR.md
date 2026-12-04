# Strauß selbst binden (Konfigurator)

Seite `/strauss-binden` (in allen Sprachen unter demselben Pfad, z. B. `/en/strauss-binden`). Der Strauß ist ein kleines
Spiel: oben die Bühne mit dem Strauß im Einschlagpapier, unten die Theke mit Papierfarben und Blumen.

- Blume an der Theke antippen → sie fliegt in den Strauß (nächster Platz in der Kuppel).
- **Verschieben mit dem Finger (oder der Maus):** Jede Blume im Strauß lässt sich ziehen. Eine Blüte der Kuppel
  tauscht den Platz mit der Blüte, auf der sie abgelegt wird. Grün, Beiwerk und Deko bleiben genau dort, wo man sie
  ablegt. Wer eine Blume aus dem Strauß hinauszieht (sie wird dabei blass), entfernt sie.
- Blüte im Strauß antippen → aufgenommen; eine zweite antippen tauscht die beiden, „Entfernen“ nimmt sie heraus.
  Tastatur: Aufgenommenes Grün/Beiwerk mit den Pfeiltasten verschieben.
- „Rückgängig“, „Neu mischen“, „Auswahl leeren“ an der Bühne; Papierfarbe wechselt sofort.
- „Fertig“ → Zusammenfassung mit Wunsch an die Floristik, PLZ/Liefertag → Warenkorb.

## Live schalten

Öffentlich ist der Konfigurator erst, wenn **beides** stimmt (`configuratorLive` in `src/lib/configurator.ts`):

1. Admin → **Strauß selbst binden** → „Konfigurator für Kund:innen einschalten“ ist an, und
2. alle Preise sind eingetragen: Preis pro Stiel für jede benutzte Preisstufe, Papier, Bindegebühr (0 ist erlaubt).

Bis dahin: Kund:innen bekommen auf `/strauss-binden` die 404-Seite, es gibt keinen Link (Startseite, „Blumen“) und keinen
Sitemap-Eintrag. **Angemeldete Admins** sehen die Seite als Vorschau (Hinweisband oben; Link „Vorschau ansehen“ im Admin)
und können – sobald die Preise vollständig sind – auch eine Testbestellung aufgeben, ohne den Schalter umzulegen.

Das Repo liefert `content/configurator.json` **ausgeschaltet und ohne Preise**. Preise stehen nur in der Datenbank.

## Daten (`content/configurator.json`, Typ `ConfiguratorConfig`)

| Feld | Bedeutung |
| --- | --- |
| `enabled` | Schalter für Kund:innen |
| `sameDay` | Same Day möglich? Aus = frühestens nächster Liefertag |
| `minStems` / `maxStems` | Mindest-/Höchstzahl der Stiele |
| `greenCounts` | Zählt Grün zur Stielzahl? Deko zählt nie (max. 5 Deko-Stecker) |
| `bindingFee` | Bindegebühr in €, `null` = noch nicht gesetzt |
| `tiers[]` | Preisstufen: `price` pro Stiel, `null` = noch nicht gesetzt |
| `papers[]` | Papierfarbe: Name, Farbe (Hex), Preis, wählbar – im Admin frei erweiterbar |
| `groups[]` | Reiter im Konfigurator |
| `flowers[]` | Blume: Name, Gruppe, Bild, Preisstufe, Platz im Strauß (`role`), wählbar |

Im Admin lassen sich Preise, Regeln, Namen, Preisstufe und „wählbar“ ändern; Blumen hinzufügen geht nur mit einem neuen
Bild im Repo (siehe unten).

## Preis und Bestellung

- Preis eines Straußes = Σ Stiele × Preis der Preisstufe + Papier + Bindegebühr (`checkBouquet`).
- Der Browser schickt nur die Auswahl (`bouquet: { paperId, stems }`, `productId: "configurator"`). `resolveLines`
  (`src/lib/orders.ts`) prüft sie gegen das Dokument und rechnet den Preis neu – Client-Preise werden nie verwendet.
- Die Bestellzeile ist eine `custom`-Zeile mit `description` („3 × Rose Dunkelrot … Papier: Kraft“), `bouquet`
  (Zusammensetzung mit Preisen zum Bestellzeitpunkt) und `image` (Vorschaubild). Dadurch zeigen Admin, Bestellseite,
  Kundenmail, interne Mail und Partner-Auftragsmail die Zusammensetzung ohne Sonderfälle.
- Kundenmail und Bestellseite zeigen die Blumennamen in der Sprache der Bestellung (`m.configurator.names`).
- Partner-Budget: für selbst gebundene Sträuße gibt es keines aus der Budget-Liste – es wird pro Bestellung eingetragen.
- Kein Lagerbestand; ausverkaufte Sorten im Admin auf „nicht wählbar“ stellen.

## Bild

- `layoutBouquet` (`src/lib/bouquet-layout.ts`) legt deterministisch fest, wo jede Blüte sitzt: eine runde Kuppel
  (wenige Blüten: symmetrischer Ring, sonst Sonnenblumen-Spirale von der Mitte nach außen), Grün außen dahinter,
  Beiwerk und Deko obenauf. Gleiche Auswahl + gleiche Anordnung = gleiches Bild.
- Die **Anordnung** gehört zur Auswahl: `bouquet.order` = Blumen-IDs von der Mitte nach außen (nur Blüten mit
  `role: "focal"`). Passt sie nicht exakt zu den Stielen, gilt die Standard-Anordnung (`bouquetOrder`).
- **Von Hand gesetzte Plätze** gehören ebenfalls zur Auswahl: `bouquet.spots` = `{ "blumen-id#n": [x, y] }` für
  Grün, Beiwerk und Deko (n = der wievielte Stiel dieser Blume). `x`/`y` sind Stufen 0–61 rund um die Mitte der
  Kuppel, gemessen am Radius des Straußes (`spotOffset`) – so bleibt eine verschobene Blume an ihrer Stelle im
  Strauß, auch wenn er wächst. Stiele ohne Eintrag sitzen am Standardplatz; Einträge für Blüten der Kuppel
  werden ignoriert (`bouquetSpots`).
- **Der Raum:** Der Strauß steht wie auf den Produktfotos auf dem Sideboard vor der sonnigen Wand
  (`public/images/konfigurator/szene/raum.webp`, in `SCENE` vergrößert und so gelegt, dass das Sideboard unter
  dem Fuß des Straußes liegt – Linie `FLOOR`). Darunter liegt ein weicher Schatten.
- Ebenen: Raum, Schatten, Einschlagpapier, dunkles Laub, Blüten, eine weiche Schattierung zum Rand (macht aus den
  flachen Bildern eine Kuppel), Vorderseite des Papiers (die Blumen sitzen IM Papier).
  Die Seite zeichnet sie als HTML-Ebenen (`BouquetPreview`), der Server dieselben mit sharp:
  `GET /api/configurator/preview/<code>` liefert ein JPEG (Warenkorb, Bestellung, Mails).
  `<code>` = `papier_blume.anzahl_…[~anordnung[~plätze]]` (`bouquetCode`), z. B.
  `rosa_eukalyptus.2_rose-dunkelrot.3~111` oder mit einem verschobenen Eukalyptus `…~111~01u0`
  (je vier Zeichen: Blume, Stiel, x, y).

## Einschlagpapier

Ein fotografiertes weißes Einschlagpapier mit Schleife (KI-Bild, Higgsfield) ist die Vorlage:
`public/images/konfigurator/papier/basis-hinten.webp` (ganzes Papier) und `basis-vorne.webp` (alles unterhalb des
vorderen Rands der Öffnung – wird über die Blumen gelegt). Jede Farbe entsteht daraus durch Einfärben, wobei Licht,
Schatten und Falten des Fotos erhalten bleiben (`src/lib/bouquet-paper.ts`).

- Farben des Repos liegen fertig gerechnet daneben (`<hex>-hinten.webp`, `<hex>-vorne.webp`; Liste
  `STATIC_PAPER_COLORS`). Neu erzeugen: lokal `curl localhost:3000/api/configurator/paper/<hex>/back|front`.
- Eine im Admin hinzugefügte Farbe braucht keine Datei: `/api/configurator/paper/<hex>/<back|front>` färbt bei Bedarf ein.
- Die Geometrie der Öffnung (Ellipse) steht als `PAPER` in `bouquet-layout.ts`; bei einem neuen Basisbild neu vermessen.

## Blumenbilder

`public/images/konfigurator/<id>.webp`: quadratisch (300 px), transparent, **der Blütenkopf in der Mitte** (aus dem
Stielfoto ausgeschnitten).

**Blüten von oben (`topView: true`):** Rosen, Nelken und Lisianthus haben ein eigenes Bild von oben (Higgsfield,
nach dem jeweiligen Stielfoto) – so sehen sie im Strauß aus wie auf den Produktfotos. Die Blüte füllt das Bild
ganz aus; im Strauß wird jede ein wenig anders gedreht und minimal anders groß, damit keine zwei gleich aussehen.
Im Admin: Häkchen „Bild zeigt die Blüte von oben“ an der Blume. Alle anderen Blumen sind Seitenansichten. Neue Blume: Bild so ablegen, Eintrag in `flowers[]` ergänzen (Repo + Migration bzw.
Datenbank), Übersetzungen in `src/i18n/messages/*/configurator.ts` (`names`).

## Analytics

`configurator_started`, `configurator_flower_added`, `configurator_completed`, danach das normale `add_to_cart`
(`product_id: "configurator"`). Siehe `docs/ANALYTICS.md`.

## Tests

Unit `tests/unit/configurator.test.ts` (Preise, Regeln, Code, Layout, Bestellzeile, Mail, Übersetzungen),
E2E `tests/e2e/configurator.spec.ts` (Fixture `tests/fixtures/content/configurator.json`: eingeschaltet, Testpreise).

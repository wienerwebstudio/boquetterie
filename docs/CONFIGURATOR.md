# Strauß selbst binden (Konfigurator)

Seite `/strauss-binden` (in allen Sprachen unter demselben Pfad, z. B. `/en/strauss-binden`): Papier wählen → Blumen einzeln
zusammenstellen → Zusammenfassung → Warenkorb. Die Vorschau wird live aus freigestellten Einzelbildern zusammengesetzt.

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
| `papers[]` | Papier: Name, Farbpunkt, Bild hinten/vorne, Preis, wählbar |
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

## Vorschaubild

- `layoutBouquet` (`src/lib/bouquet-layout.ts`) legt deterministisch fest, wo jeder Stiel sitzt: Grün hinten/außen,
  Blüten auf einer Sonnenblumen-Spirale (Mitte → außen), Deko vorne. Gleiche Auswahl = gleiches Bild.
- Die Seite zeichnet die Ebenen mit CSS (`BouquetPreview`), der Server dieselben mit sharp:
  `GET /api/configurator/preview/<code>` liefert ein JPEG (Warenkorb, Bestellung, Mails).
  `<code>` = `papier_blume.anzahl_blume.anzahl` (`bouquetCode`), z. B. `kraft_eukalyptus.2_rose-dunkelrot.3`.

## Bilder

`public/images/konfigurator/<id>.webp`, 400 × 600 px, transparent, **Stielende unten in der Mitte** (darum drehen sich
die Stiele). Neue Blume: Bild so ablegen, Eintrag in `flowers[]` ergänzen (Repo + Migration bzw. Datenbank),
Übersetzungen in `src/i18n/messages/*/configurator.ts` (`names`).

## Analytics

`configurator_started`, `configurator_flower_added`, `configurator_completed`, danach das normale `add_to_cart`
(`product_id: "configurator"`). Siehe `docs/ANALYTICS.md`.

## Tests

Unit `tests/unit/configurator.test.ts` (Preise, Regeln, Code, Layout, Bestellzeile, Mail, Übersetzungen),
E2E `tests/e2e/configurator.spec.ts` (Fixture `tests/fixtures/content/configurator.json`: eingeschaltet, Testpreise).

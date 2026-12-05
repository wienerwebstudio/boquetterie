# Wachstumsplan 30 / 60 / 90 Tage (Stand 2026-12-05)

**Alle Zielwerte sind Ziele, keine Garantien.** Rankings hängen von Google, Wettbewerb, Saison und Crawling ab.
Der Plan sagt, was wir messen, welchen Wert wir anstreben und was wir tun, wenn er verfehlt wird.

**Leitziel:** mehr **profitable organische Bestellungen** in allen relevanten Sprachen. Indexierte URLs,
Impressionen und Positionen sind nur Frühindikatoren.

**Tag 0 = Tag des Deploys** von `claude/seo-growth-engine`. Beispiel: Bei einem Deploy am 2026-12-07 fallen
Tag 30/60/90 auf 2027-01-06, 2027-02-05 und 2027-03-07.

## 1. Ausgangswerte (Search Console, Stand 2026-12-03, Angaben der Inhaber)

| Kennzahl | Wert |
|---|---|
| Sitemap-URLs gefunden | 2.646 |
| indexiert / nicht indexiert | 1.899 / 753 |
| davon „Gefunden – zurzeit nicht indexiert“ | 540 |
| Impressionen | 3.080 |
| organische Klicks | 88 (Klickrate ≈ 2,9 %) |
| externe Links | 257, davon 254 von bloomery.at |
| Anteil Bestellwert aus nicht-deutschen Shop-Versionen | ca. 43 % |

| Suchanfrage | Ø Position |
|---|---|
| blumenabo wien | 13,8 |
| flower delivery vienna austria | 24,4 |
| flowers delivery vienna | 31,6 |
| flower delivery vienna | 35,1 |
| same day flower delivery vienna | 40,5 |
| blumen bestellen wien | 58,6 |
| blumenversand wien | 66,3 |
| blumen online bestellen wien | 76,2 |

Der Zeitraum, auf den sich 3.080 Impressionen und 88 Klicks beziehen, ist nicht dokumentiert. Deshalb ist die
**Baseline B0** der 28-Tage-Export vor dem Deploy (EXTERNE-MASSNAHMEN §1). Alle „× Baseline“-Ziele unten
beziehen sich auf B0, gemessen jeweils über 28 Tage. Die acht Suchanfragen sind im SEO-Modul (Tab
„Suchanfragen“) mit dem Stichtag 2026-12-03 vorbelegt.

**Störfaktoren, die beim Lesen der Zahlen zu beachten sind:**
- **Saison:** Dezember (Weihnachten) und Februar (Valentinstag, 14.02.2027 ist ein Sonntag) treiben die Nachfrage
  unabhängig von SEO. Ein Vorjahresvergleich ist nicht möglich (Shop erst wenige Wochen online).
- **Google Ads seit 2026-12-03:** kann Klicks auf Markensuchen übernehmen. Darum Marke (blumora, bloomery) und
  Nicht-Marke getrennt lesen und Auto-Tagging prüfen.
- **Domainwechsel:** Nach der Adressänderung schwanken Rankings oft einige Wochen.

## 2. Kennzahlen und Messort

| KPI | Messort |
|---|---|
| Organische Bestellungen, Umsatz, Rohertrag, Umsatz pro Google-Klick | Admin → SEO & KI → Umsatz |
| Nicht-Marken-Klicks und -Impressionen (28 Tage) | Search Console bzw. SEO-Modul (Marke herausgefiltert) |
| Ø Position der acht Inhaber-Keywords | SEO-Modul → Suchanfragen |
| Ziel-URL = rankende URL | SEO-Modul → Suchanfragen / Kannibalisierung |
| Indexierung je Sprache und Typ | Search Console → Sitemaps (Teil-Sitemaps), SEO-Modul → Indexierung |
| Händlereinträge / Produkte genehmigt | Merchant Center → Produkte, Search Console → Händlereinträge |
| Bestellungen aus KI-Assistenten (chatgpt.com u. a.) | SEO-Modul → KI & GEO, Analytics |
| Klicks/Bestellungen je Sprachversion | SEO-Modul → Länder |

## 3. Tag 0–30: Fundament live, Signale sauber

**Arbeit:** Deploy und Live-Prüfung; Adressänderung bloomery.at; Sitemap neu einreichen; Indexierung der
Kernseiten beantragen; Merchant Center mit Feed; Google Business Profile; Bing; Search-Console-API für das
Modul; Saisonblock Weihnachten; Inhaber-Fakten F-1 bis F-3 klären.

| KPI | Ziel bis Tag 30 |
|---|---|
| Live-Prüfungen (TESTBERICHT §4) | 100 % bestanden, alle 8 Migrationen angewendet |
| Adressänderung bloomery.at | eingereicht und von Search Console bestätigt |
| Kernseiten indexiert (DE 5, EN 10, je Sprache Liefer- und „aus dem Ausland“-Seite) | ≥ 90 % laut URL-Prüfung |
| „Gefunden – zurzeit nicht indexiert“ | Ursache je Sprache/Typ belegt (Teil-Sitemaps); Ziel ≤ 450 (von 540) |
| Merchant Center | Feed abgerufen; Ziel ≥ 150 der 174 Einträge genehmigt, Ablehnungen begründet |
| Google Business Profile | angelegt, Bestätigung läuft oder abgeschlossen |
| Nicht-Marken-Impressionen (28 Tage) | ≥ 1,3 × B0 |
| „flower delivery vienna austria“ | ≤ 20 (von 24,4) |
| SEO-Modul | Baseline importiert, erste Aufgabenliste abgearbeitet (Kreislauf Runde 1) |

**Wenn verfehlt:** Indexierung bleibt zurück → Teil-Sitemap der Sprache prüfen, Gate-Ergebnis vs. Search-Console-
Stichprobe vergleichen (Schwellen in INDEXIERBARKEIT.md anpassen), interne Links prüfen. Feed-Ablehnungen →
Diagnose-Tab, meist Preis-/Versand-Abweichung.

## 4. Tag 31–60: Englischer Cluster auf Seite 1–2, Valentinstag vorbereitet

**Arbeit:** Snippets nach echten Klickraten nachschärfen (Tab Quick Wins); Kannibalisierung mit Seite ×
Suchanfrage lösen (I-4 übrige Sprachen, TSEO-10); Valentinstag-Seiten bis Mitte Jänner indexiert und ab 20.01.
verlinkt; erste Verzeichnisse und Bewertungen; Digital PR nach Rechtsfreigabe; muttersprachliches Gegenlesen.

| KPI | Ziel bis Tag 60 |
|---|---|
| flower delivery vienna austria | ≤ 12 |
| flowers delivery vienna | ≤ 18 (von 31,6) |
| flower delivery vienna | ≤ 20 (von 35,1) |
| same day flower delivery vienna | ≤ 25 (von 40,5) |
| blumen bestellen wien / blumenversand wien / blumen online bestellen wien | je ≤ 45 / ≤ 50 / ≤ 60 |
| Ziel-URL = rankende URL bei den acht Keywords | ≥ 6 von 8 |
| Nicht-Marken-Klicks (28 Tage) | ≥ 2 × B0 |
| Organische Bestellungen (28 Tage) | ≥ 1,5 × Wert bei Tag 0 (SEO-Modul → Umsatz) |
| Valentinstag-Seiten (DE, EN + weitere Gruppe „valentines“) | indexiert bis 2027-01-15 |
| Verzeichnisse mit identischen Daten (GBP, Bing, Apple, Herold, WKO, Trustpilot) | ≥ 5 von 6 live |
| Unabhängige externe Links (ohne bloomery.at) | ≥ 5 neue redaktionelle oder Verzeichnis-Links |

**Wenn verfehlt:** Position stagniert trotz Indexierung → Inhalt und interne Links der Zielseite stärken (Tab
Aufgaben, Aktion „Inhalt & interne Links“); Position gut, Klicks schwach → Snippet-Aufgabe; Klicks gut,
Bestellungen schwach → Conversion der Einstiegsseite prüfen (Umsatz pro Google-Klick).

## 5. Tag 61–90: Bestellungen skalieren, Sprachen ausrollen

**Arbeit:** Was im EN-Cluster gewirkt hat, auf die Sprachen mit Bestellungen übertragen (Tab Länder); offene
P2-Punkte nach Score (lastmod, Lieferfakten aus Daten, weitere Produktraster); Abo-Entscheidung umsetzen; zweite
PR-Welle; Muttertag (09.05.2027) vorbereiten.

| KPI | Ziel bis Tag 90 |
|---|---|
| flower delivery vienna austria / flowers delivery vienna / flower delivery vienna | je ≤ 10 (Seite 1) |
| same day flower delivery vienna | ≤ 15 |
| blumen bestellen wien / blumenversand wien | ≤ 30 |
| blumenabo wien (nur wenn Abo wieder aktiv) | ≤ 8 |
| Nicht-Marken-Klicks (28 Tage) | ≥ 3 × B0 |
| Organische Bestellungen (28 Tage) | ≥ 2 × Wert bei Tag 0 |
| Organischer Rohertrag pro Google-Klick | nicht unter dem Wert bei Tag 0 (Wachstum darf nicht durch unprofitable Klicks entstehen) |
| Sprachversionen mit organischen Bestellungen | ≥ 5 (DE, EN und ≥ 3 weitere) |
| Anteil nicht indexierter Sitemap-URLs | ≤ 15 % (bewusst ausgeschlossene dünne Seiten zählen nicht mit) |
| Bestellungen aus KI-Assistenten | im SEO-Modul sichtbar und gegenüber Tag 0 nicht gesunken |

**Wenn verfehlt:** Ursachen im Kreislauf suchen (WACHSTUMSKREISLAUF.md Schritt 7–8): Liegt es an Indexierung,
Ranking, Klickrate oder Conversion? Nur die Stufe angehen, an der es hängt.

## 6. Was wir bewusst nicht als Ziel setzen

- Mehr indexierte URLs um ihrer selbst willen. Das Gate nimmt dünne Seiten absichtlich heraus.
- Suchvolumen-Schätzungen ohne Datenbasis.
- Ranking-Versprechen gegenüber Kunden oder in Texten.

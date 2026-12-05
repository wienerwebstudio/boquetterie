# Externe Maßnahmen für die Inhaber (Stand 2026-12-05)

Alles, was **nicht** im Code erledigt werden kann: Konten, Einstellungen, Freigaben, Fakten. Abhaken in der
Reihenfolge der Abschnitte – §1 und §2 zuerst. Details und Hintergründe stehen in den verlinkten Dokumenten.

Nichts davon wurde von uns ausgeführt: Es wurde nichts gesendet, gepostet, angemeldet oder in Search Console
geändert.

---

## 1. Vor dem Deploy (heute bis zum Deploy)

- [ ] **Baseline exportieren** (Search Console → Leistung): letzte 3 Monate **und** „letzte 28 Tage vs.
      vorherige 28 Tage“, jeweils als ZIP. Zusätzlich für `/`, `/en` und `/blumenversand-wien` je Seite die
      Suchanfragen (Filter „Seite = …“). Alles unter Admin → SEO & KI → Daten importieren, sobald deployt.
      Ohne diese Baseline ist die Wirkung der Änderungen nicht messbar. ([SEO-DASHBOARD.md](../SEO-DASHBOARD.md) §10)
- [ ] Indexierungsbericht als Stichtag festhalten (Werte vom 2026-12-03 sind im Modul vorbelegt: 2.646
      gefunden, 1.899 indexiert, 753 nicht indexiert, davon 540 „Gefunden – zurzeit nicht indexiert“).
- [ ] 50 Beispiel-URLs aus „Gefunden – zurzeit nicht indexiert“ exportieren (für den Vorher-Vergleich nach
      Sprache und Typ).
- [ ] Google Ads: **Auto-Tagging (`gclid`) prüfen**. Sonst zählen Ads-Klicks seit 2026-12-03 als organisch.

## 2. Deploy und Live-Prüfung (Tag 0–1)

- [ ] Branch `claude/seo-growth-engine` deployen.
- [ ] Prüfen, dass die acht Content-Migrationen gelaufen sind (Server-Log „[blumora] content migration
      applied“, Datendokument `content-migrations`): `2026-12-05-geo-faq-payment-methods`, `…-geo-faq-abroad`,
      `…-seo-press-page`, `…-seo-home-titles`, `…-seo-delivery-page-titles`, `…-seo-landing-filters`,
      `…-seo-landing-wave2`, `…-seo-onpage`.
- [ ] Live mit curl prüfen: `https://bloomery.at/`, `/blumen/rosen`, `/en/blumen` → je **ein** 301 auf
      blumora.at; `https://blumora.at/blumen/` → 308 auf `/blumen`; `/sitemap.xml` ist ein Sitemap-Index;
      `/sitemaps/en-landing.xml` enthält `/en/send-flowers-vienna`; `/feeds/google-merchant.xml` antwortet 200.
- [ ] Neue Seiten aufrufen: `/blumen-ins-krankenhaus-liefern-wien`, `/blumen-ins-hotel-liefern-wien`,
      `/en/hospital-flower-delivery-vienna`, `/presse`.
- [ ] `npm run geo:live` ausführen und Admin → SEO & KI → „KI & GEO“ ansehen.
- [ ] Bei der Hosting-Konfiguration der Altdomain prüfen, dass bloomery.at nicht vorher selbst umleitet (sonst
      greift der 1-Sprung-301 im Code nicht) (I-13). **bloomery.at für mehrere Jahre verlängern.**

## 3. Google Search Console

- [ ] Property **bloomery.at**: Adressänderungs-Tool auf blumora.at ausführen – **erst**, wenn der einzelne 301
      live bestätigt ist (§2).
- [ ] Property **blumora.at**: `/sitemap.xml` bleibt eingereicht (erneut senden). Optional die Teil-Sitemaps
      `/sitemaps/{sprache}-{core|products|landing}.xml` einzeln einreichen und nach ~14 Tagen Indexierung je
      Sprache und Typ vergleichen.
- [ ] Indexierung beantragen (URL-Prüfung): DE `/blumenversand-wien`, `/blumen-heute-liefern-wien`,
      `/blumen-am-wochenende-liefern`, `/rosen-liefern`, `/blumen-zum-geburtstag`; EN `/en`,
      `/en/send-flowers-vienna`, `/en/same-day-flower-delivery-vienna`, `/en/send-flowers-from-abroad` und
      die übrigen Kern-Themenseiten; je Sprache Liefer- und „aus dem Ausland“-Seite (zuerst EN, TR, RU, UK, BKS,
      RO, PL). Kontingent pro Tag beachten.
- [ ] hreflang der Liefer- und Same-Day-Seiten je Sprache per URL-Prüfung stichprobenartig kontrollieren.
- [ ] **Search Console API** für das SEO-Modul einrichten: Google Cloud → API aktivieren → Service-Account mit
      JSON-Schlüssel → dessen `client_email` in der Property mit Berechtigung „Eingeschränkt“ eintragen →
      Netlify-Variablen setzen (§9) → „Jetzt synchronisieren“. ([SEO-DASHBOARD.md](../SEO-DASHBOARD.md) §3)
- [ ] Optional: Domain-Property `bloomery.at` hinzufügen, um die Altdomain auslaufen zu sehen.
- [ ] Wöchentlich: „Gefunden – zurzeit nicht indexiert“ und Leistung je Seite beobachten (siehe
      [WACHSTUMSKREISLAUF.md](./WACHSTUMSKREISLAUF.md)).

## 4. Google Merchant Center ([MERCHANT-CENTER.md](./MERCHANT-CENTER.md))

- [ ] **Versandoption entscheiden:** Standard (Variable leer) = alle aktiven Zonen, 20,00 € je Bestellung im
      Feed, kein Richtlinienrisiko, aber geringere Klickrate. Option A = `MERCHANT_FEED_SHIPPING_REGIONS=Wien`
      (7,90 €), nur zusammen mit Standort-Targeting Wien in Ads; Restrisiko bei NÖ-Adressen. Danach neu deployen.
- [ ] Konto für blumora.at anlegen, Domain bestätigen und beanspruchen, nur echte Firmendaten eintragen.
- [ ] Produktdatenquelle per geplantem Abruf (täglich): `https://blumora.at/feeds/google-merchant.xml`, Land
      Österreich, Sprache Deutsch, EUR. Optional zweite Quelle `/feeds/google-merchant-en.xml` (Englisch), nachdem
      im Merchant Center geprüft ist, dass Englisch für AT angeboten wird (nicht verifiziert).
- [ ] Rückgaberichtlinie AT (Schnittblumen: keine Rückgabe) und Versandeinstellungen, die dem Feed-Preis nicht
      widersprechen.
- [ ] Kostenlose Produkteinträge aktivieren, Google-Ads-Konto verknüpfen. Shopping/PMax nur mit
      Standort-Targeting Wien (Budget-Entscheidung).
- [ ] Rich-Results-Test für eine Produkt-URL mit `?groesse=`; Berichte „Händlereinträge“, „Produkt-Snippets“,
      „Navigationspfade“ und den Diagnose-Tab im Merchant Center beobachten.

## 5. Lokale Entität und Verzeichnisse ([OFFPAGE.md](./OFFPAGE.md) §6, [GEO.md](./GEO.md) §11)

Überall dieselben Daten: Name „Blumora“, `https://blumora.at`, Telefon und E-Mail wie im Impressum.

- [ ] **Google Business Profile** als Service-Area-Business (Adresse ausblenden, Einzugsgebiet Wien) (OP-02).
- [ ] Bing Webmaster Tools: Website bestätigen (Import aus Search Console oder `BING_SITE_VERIFICATION`),
      Sitemap einreichen (E-4). Bing Places per GBP-Import, Apple Business Connect (OP-04).
- [ ] Herold, WKO Firmen A-Z, Trustpilot; FirmenABC nur Gratis-Basis (OP-06).
- [ ] LinkedIn-**Unternehmensseite** anlegen und im Admin unter Social eintragen (ersetzt das Personenprofil in
      `sameAs`); Instagram-Bio und andere Profile angleichen (E-2, E-3, OP-13).
- [ ] Netlify: keine Firewall-/Bot-Regel, die KI-Crawler blockiert (E-6).
- [ ] Optional: Microsoft Merchant Center und Händlerprogramm für ChatGPT-Shopping prüfen; nichts automatisch
      anmelden (E-5).

## 6. Admin-Aufgaben im Shop

- [ ] Zone „Wien Umland (NÖ)“: Liefertage und Hinweistext angleichen (heute Mo–Sa vs. Di/Do/Sa) (E-1).
- [ ] Bewertungs-Links (Google, Trustpilot) in den Einstellungen eintragen; weiter echte Bewertungen sammeln,
      ohne Anreize und ohne Vorauswahl (OP-05, E-7).
- [ ] Wo es ehrlich passt, Sträuße mit den Anlässen „Hochzeit“ oder „Geburt“ markieren; Sortiment für
      „Blumenboxen“ und „Saisonal“ ergänzen. Bis dahin sind `/anlaesse/hochzeit`, `/anlaesse/geburt`,
      `/blumen/saisonal`, `/blumen/blumenboxen` noindex,follow; ab 4 bestellbaren Produkten kommen sie
      automatisch zurück.
- [ ] 6–10 echte Bestseller markieren (`bestseller=true`).
- [ ] Saisonblock der Startseite ab ca. 10. Dezember auf Weihnachten, ab ca. 20. Jänner auf Valentinstag stellen.
- [ ] Outreach → Vorlagen → „fehlende Startvorlagen ergänzen“, danach die `[…]` in den Entwürfen V1–V7 füllen.
      Versand ist erst möglich, wenn kein `[…]` mehr offen ist (§7).
- [ ] Neue Kundenbewertungen in Fremdsprachen übersetzen (EN zuerst, dann TR, RU, UK, BKS, RO), als Übersetzung
      gekennzeichnet, nie umschreiben oder erfinden (I-9).
- [ ] Muttersprachlich gegenlesen lassen: neue Startseiten-Titles/Descriptions (`src/lib/content-updates-home-seo.ts`,
      v. a. tr, bks, ru, uk, ro, pl, ar, fa), die Produktseiten-Labels `product.links.*` in 24 Sprachen, die
      Communitymedien-Entwürfe V3 (BKS, TR, PL). Alles KI-formuliert.

## 7. Outreach, PR und rechtliche Freigaben

- [ ] **Vor dem ersten echten Versand:** WKO-Rechtsservice oder Anwalt bestätigen lassen: § 174 TKG 2021, ECG-Liste,
      besonders die Grundlagen „Presse: Themenvorschlag“ und „Einkauf: Partneranfrage“. Rechtsgrundlage je
      Kontakt eintragen.
- [ ] **Anwaltliche Prüfung**, ob „früher bloomery.at“ öffentlich genannt werden darf (EU-Marke „BLOOMERY“
      eines Dritten, O-7). Bis dahin nennt die Presseseite die Altdomain nicht; nach Freigabe per eigener
      Migration ergänzen.
- [ ] Für den Presse-Pitch liefern: Gründungsdatum, Gründer/in, Ansprechperson, Zitat, Pressefotos. Die Zahlen
      „Verkäufe über ChatGPT“ und „43 % aus nicht-deutschen Shop-Versionen“ **ausdrücklich** freigeben oder
      ablehnen.
- [ ] Danach: Aufnahme in Wiener Ratgeberlisten anfragen (herold.at-Blog, vienna.at, 1000things, ganz-wien.at),
      Digital PR (brutkasten, LEADERSNET, MeinBezirk Ottakring), Communitymedien (KOSMO, Yeni Vatan, Polonika,
      biber) und Expat-Netzwerke (OP-07, OP-09, OP-10). Listen: [OUTREACH-LISTEN.md](./OUTREACH-LISTEN.md).
- [ ] Hotels, Eventlocations, Hochzeitsplanung persönlich ansprechen (Umsatzkanal, OP-12).
- [ ] Partner-Badge nur aktiven Partner-Floristen nach Gespräch geben; Partner nur mit schriftlicher Zustimmung
      öffentlich nennen.

## 8. Fakten bestätigen und Entscheidungen (`[…]`)

Ohne diese Antworten bleiben Texte bewusst vorsichtig oder Felder leer – es wird nichts erfunden.

| # | Frage | Wirkt auf |
|---|---|---|
| F-1 | Express-Formulierung „1–2 Stunden, je nach Verfügbarkeit“ bestätigen (frühestes Fenster kann bis ca. 3 h nach Bestellung enden, `SAME_DAY_MIN_MINUTES=120`) | Themenseiten, FAQ |
| F-2 | Ist WhatsApp wirklich rund um die Uhr besetzt? (`whatsappSupport247` steuert „rund um die Uhr“) | Themenseiten, JSON-LD |
| F-3 | Übergabe im Krankenhaus (Information oder Station?) und im Restaurant | Krankenhaus-/Hotelseiten, FAQ `f-hospital`, EN-Restaurant-Abschnitt (O-5) |
| F-4 | Rückgaberecht für Topfpflanzen und Geschenkartikel (14 Tage ja/nein, Kosten) | JSON-LD-Override für `pflanzen`, Merchant Center |
| F-5 | Google Pay: wird es angeboten? (Einstellung aus, Themenseiten nennen es in 59 Abschnitten) (O-4) | Themenseiten-Texte |
| F-6 | In welchen Sprachen antwortet WhatsApp-/Telefon-Service tatsächlich? (O-2) | FAQ `f-languages`, `availableLanguage` |
| F-7 | Gründungs-/Startdatum (O-1); ein Partnerfloristik-Betrieb oder mehrere? (O-3) | Über uns, JSON-LD, Presse |
| F-8 | Feiertagsplan 24.12.2026–06.01.2027, Live-`blackoutDates` bestätigen (O-6) – wird jetzt öffentlich angezeigt | `/lieferung`, llms.txt |
| F-9 | Ist `products.colors[0]` die Hauptfarbe? | Kategorie „Weiße Blumen“ |
| F-10 | Saisonfenster für Link-Module bestätigen (z. B. Valentinstag ab 20.01., Muttertag 20.04.–14.05., Ostern 10.03.–25.04.) | `src/lib/landing-topics.ts` |
| E-1 | **Abo-Seite** `/blumen-abo` wieder einschalten? „blumenabo wien“ steht auf Position 13,8, die Seite ist noindex (`subscriptionEnabled=false`) | schnellster deutscher Quick Win |
| E-2 | **x-default** auf Englisch statt Deutsch? (I-6) | hreflang |
| E-3 | **hreflang zwischen Themenseiten** verschiedener Sprachen (umgesetzt als Code-Tabelle) bestätigen oder zurücknehmen (Keyword- und Programmatic-Analyse waren uneins) | Themenseiten |
| E-4 | Versandoption Merchant Center (§4) | Feed |
| E-5 | Wertbasis im SEO-Modul (Rohertrag; ohne vollständige Floristen-Budgets Umsatz × Marge) bestätigen; Mitbewerber-Marken eintragen | SEO-Modul |
| E-6 | „Blumen für Männer“, „Gratis-Lieferung“: Produktauswahl festlegen | Themenseiten |

## 9. Umgebungsvariablen (Netlify)

| Variable | Wann | Wert |
|---|---|---|
| `MERCHANT_FEED_SHIPPING_REGIONS` | nach Entscheidung §4 | leer (= alle Zonen, 20,00 €) oder `Wien` |
| `INDEXNOW_KEY` | nach Bing-Bestätigung | z. B. `openssl rand -hex 16`; danach `https://blumora.at/indexnow-key.txt` prüfen ([INDEXNOW.md](./INDEXNOW.md)) |
| `GSC_SERVICE_ACCOUNT_JSON` | API-Modus SEO-Modul | Inhalt der JSON-Schlüsseldatei, **als Secret** |
| `GSC_SITE_URL` | API-Modus | `sc-domain:blumora.at` |
| `GSC_SYNC_DAYS`, `GSC_URL_INSPECTION_DAILY` | optional | Standard 5 bzw. 0 |
| `CRON_SECRET` | muss gesetzt sein | wie bei den anderen Crons (für `cron-seo-sync`) |
| `BING_SITE_VERIFICATION` | optional | falls Bing nicht per Search-Console-Import bestätigt wird |

Nach jeder Änderung neu deployen.

## 10. E2E-Tests in CI

`npx playwright test` lief in der Verifikation lokal mit 0 Fehlschlägen ([TESTBERICHT.md](./TESTBERICHT.md)).
Empfehlung: denselben Lauf in CI vor jedem Deploy (`docs/TESTING.md`).

# Blumora – Admin-Bereich

Der Admin-Bereich liegt unter **`/admin`** und ist für Mitarbeiter:innen ohne Programmierkenntnisse gedacht.

## Anmelden

1. In `.env.local` (Vorlage: `.env.example`) `ADMIN_PASSWORD` setzen. Optional `ADMIN_SECRET` (langer Zufallswert, signiert das Login-Cookie; ohne ihn wird das Passwort als Secret verwendet).
2. `/admin/login` aufrufen und das Passwort eingeben. Die Sitzung gilt 12 Stunden (Cookie `bl_admin`, httpOnly, signiert mit HMAC-SHA256).
3. Abmelden über den Button unten in der Navigation.

Ist `ADMIN_PASSWORD` nicht gesetzt, zeigt die Login-Seite einen Hinweis und verweigert jede Anmeldung. Die Absicherung passiert in `src/proxy.ts` (für `/admin/*` und `/api/admin/*`) **und** zusätzlich in jeder Server Action (`requireAdmin()`).

## Bestellungen im Alltag

- **Heute liefern** (`/admin/lieferungen`, `?tag=morgen` für morgen): bezahlte Lieferungen des Tages als Karten nach Zeitfenster – Adresse öffnet Google Maps, Telefon ruft an, Knöpfe „Unterwegs“ und „Zugestellt“ (Kund:in bekommt die Status-Mail). Erledigte stehen unten.
- **Bestellungen** (`/admin/bestellungen?ansicht=…`): `aktuell` (Standard: bezahlt, ab heute plus Überfällige der letzten 7 Tage), `heute`, `morgen`, `kommende` (ab übermorgen), `ohne-partner`, `nicht-bestaetigt`, `unbezahlt`, `alle`; dazu „Abgebrochene Kasse“. Sortiert nach Liefertag. Am Handy Karten statt Tabelle. Export und „Unbezahlte bereinigen“ unter „Mehr …“.
- Navigation und Übersicht zeigen die Zähler (Heute, Morgen, Ohne Partner, Nicht bestätigt). Regeln: `src/lib/order-views.ts`.

## Was kann bearbeitet werden?

| Bereich | URL | Datei |
| --- | --- | --- |
| Übersicht (Kennzahlen, neueste Bestellungen) | `/admin` | – |
| Bestellungen (Liste, Detail, Status + Notiz, interne Notiz; Export CSV/Positionen/JSON mit Filter, `/admin/bestellungen/export?format=orders\|lines\|json`) | `/admin/bestellungen` | `data/orders.json` |
| Produkte (Größen/Preise, Bilder, Zuordnung, Lager, Same-Day, SEO) | `/admin/produkte` | `content/products.json` |
| Kategorien (inkl. Regeln) | `/admin/kategorien` | `content/categories.json` |
| Anlässe | `/admin/anlaesse` | `content/occasions.json` |
| Extras | `/admin/extras` | `content/extras.json` |
| Liefergebiete (PLZ, Gebühren, Liefertage, Fristen, Zeitfenster) | `/admin/liefergebiete` | `content/delivery-zones.json` |
| Anfragen (Sonderwünsche/Lieferfragen von `/anfrage` + Kontaktformular; Status, Notiz, „Angebot erstellen“ vorausgefüllt) – siehe `docs/INQUIRIES.md` | `/admin/anfragen` | `data/custom-requests.json`, `data/contact-messages.json` |
| Gutscheine | `/admin/gutscheine` | `content/coupons.json` |
| FAQ | `/admin/faq` | `content/faqs.json` |
| Bewertungen | `/admin/bewertungen` | `content/reviews.json` |
| Blumen-Abo (Pläne, Rhythmen, Texte) + Anfragen | `/admin/blumen-abo`, `/admin/blumen-abo/anfragen` | `content/subscription.json`, `data/subscription-requests.json` |
| Startseite (alle Abschnitte) | `/admin/startseite` | `content/homepage.json` |
| Seiten (Über uns, Lieferung, Kontakt, Impressum, …) | `/admin/seiten` | `content/pages.json` |
| Landingpages | `/admin/landingpages` | `content/landing-pages.json` |
| SEO & KI (Search Console per API oder CSV-Import, Chancen-Score, Aufgabenliste, organischer Umsatz je Landingpage, Indexierung, GEO-Report) – siehe `docs/SEO-DASHBOARD.md` | `/admin/seo` | `data/seo-*.json` |
| Einstellungen (Marke/Kontakt, WhatsApp & Social Media, Ankündigung, Funktionen, Sperrtage, Zahlungsarten, Bestellstatus, SEO, Vertrauenselemente) | `/admin/einstellungen` | `content/settings.json` |
| Partner-Abrechnung (Offen/bezahlt je Partner, Zahlungen & Korrekturen, „Abrechnung ab“, Portal-E-Mails, Aufträge ohne Partner zuordnen, CSV je Monat) – siehe `docs/PARTNER-PORTAL.md` | `/admin/partner-abrechnung` | `data/partner-portal.json`, `data/partner-ledger.json` |
| Newsletter (Liste + CSV-Export) | `/admin/newsletter`, `/api/admin/newsletter.csv` | `data/newsletter.json` |

### Bedienung

- **Neu**-Button auf jeder Liste → leeres Formular. IDs und Slugs werden automatisch aus dem Namen erzeugt, wenn sie leer bleiben.
- Bilder werden als Pfad unter `/public` eingetragen (z. B. `/images/products/amour-1.jpg`) und im Formular als Vorschau angezeigt. Dateien vorher hochladen (Git/FTP).
- Listen (Größen, Zeitfenster, Bilder, Abschnitte) haben Zeilen, die hinzugefügt, sortiert und entfernt werden können.
- **JSON-Modus** (Schalter oben rechts): Rohdaten direkt bearbeiten – für Power-User. Ungültiges JSON wird abgewiesen.
- Nach dem Speichern wird der Shop sofort aktualisiert (`revalidatePath("/", "layout")`).
- Der Preis „ab“ eines Produkts wird automatisch aus der günstigsten Größe berechnet.
- **WhatsApp & Social Media** (Einstellungen): `brand.social.whatsapp` (Chat-Link, z. B. `https://wa.me/message/…`), `brand.social.instagram`, `brand.social.x`, `brand.social.linkedin` (dazu weiter `facebook`, `pinterest`, `tiktok`) und der Schalter `whatsappSupport247`. Nur vollständige `https://`-Links zählen; ein leeres Feld blendet den Link überall aus. Der WhatsApp-Link erscheint als runder Button unten rechts (unten links auf Arabisch/Persisch; nicht in der Kasse und ihrer Zahlungsrückkehr, ausgeblendet bei offenem Warenkorb/Suche/Menü/Cookie-Hinweis, über der mobilen „In den Warenkorb“-Leiste), in der Vertrauenszeile der Startseite, oben auf `/kontakt`, am Ende der FAQ, auf der Bestellstatusseite, in der Bestellbestätigung (alle Sprachen), als kleine Zeile in der Kasse und im Footer. „24/7“ bzw. „rund um die Uhr“ steht nur bei eingeschaltetem `whatsappSupport247`. Instagram: Abschnitt „Folge uns auf Instagram“ vor dem Footer der Startseite und auf „Über uns“. Alle Profil-Links (ohne WhatsApp) stehen als `sameAs` im Organisations-JSON-LD. In Postgres setzt die Content-Migration `2026-11-23-whatsapp-social-links` die Links nur, wo noch nichts eingetragen ist.
- **Landingpages:** Die Produktauswahl kombiniert Anlässe, Kategorie, Farben und Saisons (bei Farben/Saisons genügt eine Übereinstimmung). In Absatztexten wird `[Linktext](/pfad)` zu einem Link auf eine Shop-Seite, z. B. `[Firmenkunden](/firmenkunden)`. Unter jeder Landingpage stehen automatisch Links zu acht weiteren Landingpages („Weitere Anlässe & Themen“); die Gruppen dafür stehen in `src/lib/landing-links.ts`, neue Seiten ohne Gruppe laufen unter „weitere“.

## Wo liegen die Daten?

- `content/*.json` – redaktionelle Inhalte, versioniert in Git. Der Admin schreibt die Dateien direkt (atomar über eine temporäre Datei).
- `data/*.json` – Laufzeitdaten (Bestellungen, Newsletter, Abo-Anfragen), nicht versioniert.

Beim Deployment muss das Dateisystem beschreibbar sein (klassischer Node-Server, Docker-Volume). Auf rein serverlosen Plattformen ohne persistente Festplatte gehen Änderungen verloren – dann Datenbank anbinden (siehe unten).

## Technischer Aufbau

- `src/proxy.ts` – Cookie-Prüfung für `/admin/*` und `/api/admin/*` (Web Crypto, läuft auch auf Edge).
- `src/lib/admin-auth.ts` – Signieren/Prüfen des Session-Tokens; `src/lib/admin-session.ts` – `requireAdmin()` für Server Actions.
- `src/app/api/admin/login|logout` – Login/Logout-Endpunkte; `src/app/admin/login` – Login-Seite.
- `src/components/admin/schemas.ts` – **Feldschemata** aller Entitäten. Neue Felder = hier eine Zeile ergänzen; Formular und Validierung folgen automatisch.
- `src/components/admin/entity-form.tsx` – generisches Formular (Text, Zahl, Ja/Nein, Auswahl, Mehrfachauswahl, Tags, Listen, Bild, Datum, Uhrzeit, JSON-Modus).
- `src/app/admin/actions.ts` – `saveEntity`, `deleteEntity`, `saveSingleton` (Validierung + Schreiben über `cms.ts`).
- `src/app/admin/bestellungen/actions.ts` – Statuswechsel und interne Notiz für Bestellungen.
- `src/app/admin/[collection]/…` – generische Listen-/Bearbeitungsseiten; `einstellungen`, `startseite`, `blumen-abo` – Singleton-Editoren.

## Datenbank statt JSON-Dateien

Der Shop läuft ohne Konfiguration mit den JSON-Dateien in `content/` und `data/`. Sobald `DATABASE_URL` gesetzt ist, liegen alle Inhalte und Laufzeitdaten in Postgres – der Admin-Code bleibt unverändert, weil er nur die typisierten Getter aus `src/lib/cms.ts` kennt. Einrichtung, Migration und Seed: siehe `docs/DATABASE.md`; Hosting-Optionen: `docs/DEPLOYMENT.md`.

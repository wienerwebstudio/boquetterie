# IndexNow – geänderte Seiten an Bing melden

Stand 2026-12-05. Teil von [GEO.md](./GEO.md) (G-10). Ziel: Neue oder geänderte Produkte, Themenseiten,
FAQ-Antworten und Liefergebiete kommen schneller in den Bing-Index. Auf diesen Index greifen Copilot und
(unter anderem) die ChatGPT-Suche zu. Das ist eine **Hypothese** zur Beschleunigung, keine Garantie für
Indexierung oder Rankings.

## Funktionsweise

- Code: `src/lib/indexnow.ts` (URL-Liste, Versand), `src/app/indexnow-key.txt/route.ts` (Schlüsseldatei),
  Aufruf in `saveEntity` (`src/app/admin/actions.ts`) über `after()`. Der Ping läuft also erst nach der Antwort an
  den Admin. Ein Fehler wird nur protokolliert (`[indexnow] …`) und hat keinen Einfluss auf das Speichern.
- Welche URLs (absolut, alle Live-Sprachen):

| Admin-Sammlung | gemeldete URLs |
|---|---|
| Produkte (nur aktive) | `/produkt/{slug}`, `/en/product/{slug}`, `/tr/urun/{slug}` … |
| Themenseiten (deutsch) | `/{slug}` |
| FAQ | `/faq`, `/en/faq`, … |
| Liefergebiete | `/lieferung`, `/en/delivery`, … |
| alles andere | nichts |

- Endpunkt `https://api.indexnow.org/indexnow` (POST, JSON mit `host`, `key`, `keyLocation`, `urlList`).
  Gesendet werden nur URLs des Shop-Hosts aus `settings.seo.siteUrl`, nie an `localhost`.

## Einrichten (Inhaber, einmalig)

1. Schlüssel erzeugen: `openssl rand -hex 16` (8–128 Zeichen aus `A–Z a–z 0–9 -`).
2. In Netlify als Umgebungsvariable `INDEXNOW_KEY` setzen und neu deployen.
3. Prüfen: `https://blumora.at/indexnow-key.txt` liefert den Schlüssel (ohne Variable: 404).
4. Bing Webmaster Tools (GEO.md E-4): Website bestätigen. Unter „IndexNow“ erscheinen danach die gemeldeten URLs.

Der Schlüssel ist laut Protokoll öffentlich, kommt aber trotzdem nicht ins Repository.

## Ohne Variable

Ohne `INDEXNOW_KEY` passiert nichts: kein Netzwerkaufruf, `/indexnow-key.txt` antwortet 404.

## Tests

`tests/unit/indexnow.test.ts`: Schlüsselprüfung, URL-Liste je Sammlung und Sprache, ohne Schlüssel kein Aufruf,
Format der Anfrage, keine Ausnahme bei Netzwerkfehlern, Schlüsseldatei 404/200.

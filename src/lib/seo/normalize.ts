/**
 * Normalisation of Search Console keys (queries, page URLs, countries) and helpers to read the
 * language / page type of a public path. Pure.
 */
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import { resolvePublicPath, stripLocale } from "@/i18n/paths";
import { pageTypeFromPath, type PageType } from "@/components/analytics/event-props";

/** trim, lower case, single spaces, NFC. */
export function normalizeQuery(q: string): string {
  return (q ?? "").normalize("NFC").trim().toLocaleLowerCase("de-AT").replace(/\s+/g, " ");
}

/** Hosts of the shop; bloomery.at is the old domain (redirects to blumora.at). */
const OWN_HOSTS = new Set(["blumora.at", "www.blumora.at"]);
const LEGACY_HOSTS = new Set(["bloomery.at", "www.bloomery.at"]);

export interface PageRef {
  /** Path without host, query and fragment, decoded, no trailing slash (except "/"); `/de/x` → `/x`. */
  path: string;
  /** URL of the old domain bloomery.at. */
  legacy: boolean;
  /** Host given but neither blumora.at nor bloomery.at. */
  foreign: boolean;
}

export function parsePageUrl(url: string): PageRef {
  const raw = (url ?? "").trim();
  let host = "";
  let pathname = "/";
  try {
    const u = new URL(raw, "https://blumora.at");
    host = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) || raw.startsWith("//") ? u.hostname.toLowerCase() : "";
    pathname = u.pathname || "/";
  } catch {
    pathname = raw.split(/[?#]/)[0] || "/";
  }
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    /* keep the encoded path */
  }
  path = path.normalize("NFC").replace(/\/{2,}/g, "/");
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 1) path = path.replace(/\/+$/, "") || "/";
  // German pages live without prefix; /de/* redirects there.
  if (path === `/${DEFAULT_LOCALE}`) path = "/";
  else if (path.startsWith(`/${DEFAULT_LOCALE}/`)) path = path.slice(DEFAULT_LOCALE.length + 1);
  const legacy = LEGACY_HOSTS.has(host);
  return { path, legacy, foreign: Boolean(host) && !legacy && !OWN_HOSTS.has(host) && host !== "localhost" };
}

export const normalizePagePath = (url: string) => parsePageUrl(url).path;

/** Language of a public path: the locale prefix, else German. */
export function pageLocale(path: string): Locale {
  const first = (path || "/").split("/").filter(Boolean)[0];
  return first && first !== DEFAULT_LOCALE && isLocale(first) ? first : DEFAULT_LOCALE;
}

/** Page type (home, product, category, occasion, landing, …) of a public path in any language. */
export function pageKind(path: string): PageType {
  return pageTypeFromPath(path);
}

/** Language-independent identity of a page (`/en/flowers/rosen` and `/blumen/rosen` → `/blumen/rosen`). Topic pages stay per language. */
export function pageIdentity(path: string): string {
  const resolved = resolvePublicPath(path);
  if (!resolved) return path;
  const kind = pageTypeFromPath(path);
  // Topic pages are written per language – not translations of each other.
  if (kind === "landing") return path;
  return stripLocale(resolved.internal);
}

/** Two different paths that are the same page in two languages. */
export function isLanguageVariant(a: string, b: string): boolean {
  return a !== b && pageLocale(a) !== pageLocale(b) && pageIdentity(a) === pageIdentity(b);
}

/** English and German names of the most frequent countries → ISO 3166-1 alpha-3 (GSC uses alpha-3). */
const COUNTRY_NAMES: Record<string, string> = {
  austria: "AUT", österreich: "AUT", oesterreich: "AUT",
  germany: "DEU", deutschland: "DEU",
  switzerland: "CHE", schweiz: "CHE",
  italy: "ITA", italien: "ITA",
  "united states": "USA", "vereinigte staaten": "USA", usa: "USA",
  "united kingdom": "GBR", "vereinigtes königreich": "GBR", uk: "GBR",
  turkey: "TUR", türkiye: "TUR", türkei: "TUR", turkiye: "TUR",
  poland: "POL", polen: "POL",
  hungary: "HUN", ungarn: "HUN",
  romania: "ROU", rumänien: "ROU",
  slovakia: "SVK", slowakei: "SVK",
  czechia: "CZE", "czech republic": "CZE", tschechien: "CZE",
  slovenia: "SVN", slowenien: "SVN",
  croatia: "HRV", kroatien: "HRV",
  serbia: "SRB", serbien: "SRB",
  "bosnia & herzegovina": "BIH", "bosnia and herzegovina": "BIH", "bosnien und herzegowina": "BIH",
  ukraine: "UKR",
  russia: "RUS", russland: "RUS",
  bulgaria: "BGR", bulgarien: "BGR",
  france: "FRA", frankreich: "FRA",
  spain: "ESP", spanien: "ESP",
  netherlands: "NLD", niederlande: "NLD",
  sweden: "SWE", schweden: "SWE",
  norway: "NOR", norwegen: "NOR",
  denmark: "DNK", dänemark: "DNK",
  finland: "FIN", finnland: "FIN",
  albania: "ALB", albanien: "ALB",
  iran: "IRN",
  "united arab emirates": "ARE", "vereinigte arabische emirate": "ARE",
  "saudi arabia": "SAU", "saudi-arabien": "SAU",
  canada: "CAN", kanada: "CAN",
  australia: "AUS", australien: "AUS",
  india: "IND", indien: "IND",
};

/** `aut`/`AUT`/`Austria`/`Österreich` → `AUT`; unknown names stay as given (trimmed). */
export function countryIso3(v: string): string {
  const raw = (v ?? "").trim();
  if (/^[a-z]{3}$/i.test(raw)) return raw.toUpperCase();
  return COUNTRY_NAMES[raw.toLocaleLowerCase("de-AT")] ?? raw;
}

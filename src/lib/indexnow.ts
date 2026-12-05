/**
 * IndexNow (GEO, docs/seo/GEO.md G-10, docs/seo/INDEXNOW.md): after an admin save, tell Bing and
 * the other IndexNow engines which public URLs changed, so new or edited products, topic pages and
 * FAQ answers reach the Bing index (Copilot, ChatGPT search) faster – in every shop language.
 *
 * Env-activated: without a valid `INDEXNOW_KEY` nothing is sent and the key file route answers 404.
 * The key is not a secret (the protocol publishes it at /indexnow-key.txt) but stays out of the repo.
 * Pure helpers + one fetch; never throws, so a failed ping can never break an admin save.
 */
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";
import { routes } from "@/lib/urls";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
/** Path of the key file (served by src/app/indexnow-key.txt/route.ts). */
export const INDEXNOW_KEY_PATH = "/indexnow-key.txt";
/** Protocol limit per request. */
const MAX_URLS = 10_000;

/** The configured key, or null when IndexNow is off (missing or not 8–128 of [A-Za-z0-9-]). */
export function indexNowKey(env: Record<string, string | undefined> = process.env): string | null {
  const key = env.INDEXNOW_KEY?.trim();
  return key && /^[A-Za-z0-9-]{8,128}$/.test(key) ? key : null;
}

type Entity = Record<string, unknown>;

/**
 * Public URLs (absolute, every live language where the page exists) affected by saving one
 * entity of an admin collection. Collections without public pages of their own → [].
 */
export function indexNowUrlsFor(collection: string, entity: Entity, siteUrl: string, locales: readonly Locale[]): string[] {
  const base = siteUrl.replace(/\/$/, "");
  const abs = (path: string) => `${base}${path === "/" ? "" : path}`;
  const everyLanguage = (germanPath: string) => locales.map((l) => abs(localizePath(l, germanPath)));
  const slug = typeof entity.slug === "string" ? entity.slug.trim() : "";
  switch (collection) {
    case "products":
      return slug && entity.active !== false ? everyLanguage(routes.product(slug)) : [];
    case "landing-pages": {
      // The admin collection holds the German topic pages; translations have their own slugs.
      const locale = typeof entity.locale === "string" && entity.locale ? entity.locale : DEFAULT_LOCALE;
      return slug && locale === DEFAULT_LOCALE ? [abs(`/${slug}`)] : [];
    }
    case "faqs":
      return everyLanguage(routes.faq);
    case "delivery-zones":
      return everyLanguage(routes.delivery);
    default:
      return [];
  }
}

export interface IndexNowResult {
  sent: boolean;
  status?: number;
  reason?: string;
}

/**
 * POST the URLs to IndexNow. No-op (sent: false) without key, without URLs or for URLs of another
 * host. `fetchImpl` is injectable for tests.
 */
export async function submitIndexNow(
  urls: string[],
  siteUrl: string,
  opts: { key?: string | null; fetchImpl?: typeof fetch } = {},
): Promise<IndexNowResult> {
  const key = opts.key === undefined ? indexNowKey() : opts.key;
  if (!key) return { sent: false, reason: "no-key" };
  let host: string;
  try {
    host = new URL(siteUrl).host;
  } catch {
    return { sent: false, reason: "bad-site-url" };
  }
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(host)) return { sent: false, reason: "local-site-url" };
  const list = [...new Set(urls)].filter((u) => {
    try {
      return new URL(u).host === host;
    } catch {
      return false;
    }
  }).slice(0, MAX_URLS);
  if (!list.length) return { sent: false, reason: "no-urls" };
  const origin = new URL(siteUrl).origin;
  try {
    const res = await (opts.fetchImpl ?? fetch)(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `${origin}${INDEXNOW_KEY_PATH}`, urlList: list }),
      signal: AbortSignal.timeout(8000),
    });
    return { sent: res.ok, status: res.status, ...(!res.ok && { reason: "http" }) };
  } catch {
    return { sent: false, reason: "network" };
  }
}

/**
 * Old domain (bloomery.at) → blumora.at in ONE permanent hop.
 *
 * Runs at the very start of the proxy, before the public path is rewritten to the internal
 * `/{locale}/…` route. (The host redirects in next.config.ts see the rewritten path, which
 * produced chains like bloomery.at/blumen → blumora.at/de/blumen → blumora.at/blumen.)
 * The target is the canonical public URL: `/de/…`, German segments under another language
 * and trailing slashes are resolved here as well, so there is never a second hop.
 * `/api/…` stays reachable on the old host (webhooks registered with the old URL).
 *
 * Pure – unit-tested in tests/unit/legacy-host.test.ts.
 */
import { normalizeTrailingSlash, resolvePublicPath } from "@/i18n/paths";

export const CANONICAL_ORIGIN = "https://blumora.at";
const LEGACY_HOST = /^(www\.)?bloomery\.at$/i;

/** Absolute redirect target for a request on the old domain, or `null` when nothing to do. */
export function legacyHostRedirect(host: string | null | undefined, pathname: string, search = ""): string | null {
  const hostname = (host ?? "").split(":")[0].trim();
  if (!LEGACY_HOST.test(hostname)) return null;
  if (pathname === "/api" || pathname.startsWith("/api/")) return null;
  let path = normalizeTrailingSlash(pathname) ?? pathname;
  const resolved = resolvePublicPath(path);
  if (resolved?.redirect !== undefined) path = resolved.redirect || "/";
  return `${CANONICAL_ORIGIN}${path}${search}`;
}

import "server-only";
import { createSign } from "node:crypto";

/**
 * Google service account → OAuth access token, without a new dependency (RS256 via node:crypto).
 * Only the READ scope of Search Console is requested. The key never leaves the server and is
 * never logged. See docs/SEO-DASHBOARD.md.
 */

export const GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";

export interface ServiceAccount { client_email: string; private_key: string; token_uri: string }

/** GSC_SERVICE_ACCOUNT_JSON: the key file content, raw JSON (one line) or Base64. null when unusable. */
export function parseServiceAccount(raw: string | undefined): ServiceAccount | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  const candidates = [value];
  if (!value.startsWith("{")) {
    try {
      candidates.push(Buffer.from(value, "base64").toString("utf8").trim());
    } catch {
      /* not Base64 */
    }
  }
  for (const c of candidates) {
    try {
      const j = JSON.parse(c) as Partial<Record<string, unknown>>;
      if (typeof j.client_email === "string" && typeof j.private_key === "string" && j.private_key.includes("PRIVATE KEY")) {
        return {
          client_email: j.client_email,
          private_key: j.private_key.replace(/\\n/g, "\n"),
          token_uri: typeof j.token_uri === "string" && j.token_uri.startsWith("https://") ? j.token_uri : DEFAULT_TOKEN_URI,
        };
      }
    } catch {
      /* try the next form */
    }
  }
  return null;
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Signed JWT assertion for the token endpoint (exp = iat + 3600). */
export function buildAssertion(sa: ServiceAccount, nowSec: number): string {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: GSC_SCOPE, aud: sa.token_uri, iat: nowSec, exp: nowSec + 3600 }));
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  return `${header}.${claims}.${b64url(signer.sign(sa.private_key))}`;
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;
const cache = new Map<string, { token: string; exp: number }>();

/** Error with the HTTP status only – never the response body or the key. */
export class GscHttpError extends Error {
  constructor(public status: number | string, public path: string) {
    super(`Search Console ${path}: HTTP ${status}`);
  }
}

/** Access token, cached in memory until 60 s before it expires. */
export async function getAccessToken(sa: ServiceAccount, { fetchImpl = fetch as Fetch, now = Date.now() }: { fetchImpl?: Fetch; now?: number } = {}): Promise<string> {
  const hit = cache.get(sa.client_email);
  if (hit && hit.exp - 60_000 > now) return hit.token;
  const body = new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: buildAssertion(sa, Math.floor(now / 1000)) });
  const res = await fetchImpl(sa.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new GscHttpError(res.status, "token");
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new GscHttpError("no-token", "token");
  cache.set(sa.client_email, { token: json.access_token, exp: now + (json.expires_in ?? 3600) * 1000 });
  return json.access_token;
}

/** Test helper: forget cached tokens. */
export function clearTokenCache() {
  cache.clear();
}

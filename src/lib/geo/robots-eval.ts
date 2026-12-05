/**
 * robots.txt evaluation after RFC 9309 – pure, no imports, so it also runs in the
 * plain-Node live check (`scripts/geo-live-check.mjs`, Node ≥ 22.18 strips the types).
 *
 * - Group choice: the group whose user-agent token equals the crawler's product token
 *   (case-insensitive), else the longest group token that is a prefix of it (Google's
 *   behaviour for e.g. "Googlebot-News" → "googlebot"), else the `*` group. Several groups
 *   with the same token are merged.
 * - Rule choice: the longest matching path pattern wins (`*` wildcard, `$` end anchor);
 *   on a tie `allow` wins. No matching rule → allowed. `/robots.txt` is always allowed.
 *
 * Used by the GEO report (src/lib/geo/audit.ts) and tests/unit/robots.test.ts so that a
 * later change ("block AI bots") cannot silently switch off ChatGPT/Perplexity/Bing access.
 */

export interface RobotsRule {
  userAgent?: string | string[];
  allow?: string | string[];
  disallow?: string | string[];
}

interface Group {
  agents: string[];
  allow: string[];
  disallow: string[];
}

const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function toGroups(rules: RobotsRule | RobotsRule[] | undefined): Group[] {
  if (!rules) return [];
  return (Array.isArray(rules) ? rules : [rules]).map((r) => ({
    agents: list(r.userAgent).map((a) => a.trim().toLowerCase()),
    allow: list(r.allow),
    disallow: list(r.disallow),
  }));
}

/** Parses robots.txt text into rule groups (consecutive `User-agent` lines share one group). */
export function parseRobotsTxt(text: string): { rules: RobotsRule[]; sitemaps: string[] } {
  const rules: RobotsRule[] = [];
  const sitemaps: string[] = [];
  let current: { userAgent: string[]; allow: string[]; disallow: string[] } | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { userAgent: [], allow: [], disallow: [] };
        rules.push(current);
      }
      current.userAgent.push(value);
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === "sitemap") sitemaps.push(value);
    else if (current && key === "allow") current.allow.push(value);
    else if (current && key === "disallow") current.disallow.push(value);
  }
  return { rules, sitemaps };
}

/** Group for a product token such as "OAI-SearchBot" (not a full user-agent header). */
function pickGroup(groups: Group[], userAgent: string): Group | null {
  const ua = userAgent.trim().toLowerCase();
  const exact = groups.filter((g) => g.agents.includes(ua));
  if (exact.length) return merge(exact);
  let best = "";
  for (const g of groups) for (const a of g.agents) if (a !== "*" && ua.startsWith(a) && a.length > best.length) best = a;
  if (best) return merge(groups.filter((g) => g.agents.includes(best)));
  const star = groups.filter((g) => g.agents.includes("*"));
  return star.length ? merge(star) : null;
}

function merge(groups: Group[]): Group {
  return { agents: groups.flatMap((g) => g.agents), allow: groups.flatMap((g) => g.allow), disallow: groups.flatMap((g) => g.disallow) };
}

/** True when `pattern` (robots syntax with `*` and `$`) matches the start of `path`. */
export function patternMatches(pattern: string, path: string): boolean {
  if (!pattern) return false;
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const re = body.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(`^${re}${anchored ? "$" : ""}`).test(path);
}

/** Whether `userAgent` (a product token such as "OAI-SearchBot") may fetch `path` under `rules`. */
export function isAllowed(rules: RobotsRule | RobotsRule[] | undefined, userAgent: string, path: string): boolean {
  if (path === "/robots.txt") return true;
  const group = pickGroup(toGroups(rules), userAgent);
  if (!group) return true;
  let bestLen = -1;
  let allowed = true;
  const entries: [string, boolean][] = [...group.allow.map((p): [string, boolean] => [p, true]), ...group.disallow.map((p): [string, boolean] => [p, false])];
  for (const [pattern, allow] of entries) {
    if (!patternMatches(pattern, path)) continue;
    if (pattern.length > bestLen || (pattern.length === bestLen && allow)) {
      bestLen = pattern.length;
      allowed = allow;
    }
  }
  return allowed;
}

/**
 * Crawlers that must keep access – search indexes and on-demand fetchers of AI assistants
 * (ChatGPT, Perplexity, Claude, Copilot/Bing, Google, Apple, DuckDuckGo) and their training
 * crawlers (left open on purpose, see docs/seo/GEO.md §2).
 */
export const AI_AND_SEARCH_CRAWLERS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "Perplexity-User", "Claude-SearchBot", "Claude-User",
  "ClaudeBot", "Bingbot", "Googlebot", "Google-Extended", "Applebot", "Applebot-Extended", "DuckAssistBot",
] as const;

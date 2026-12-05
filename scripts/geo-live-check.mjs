#!/usr/bin/env node
/**
 * GEO live check (docs/seo/GEO.md §8.4): can AI crawlers read the live shop, and do the main pages
 * state the same core facts as /llms.txt? Read-only: GET requests only, at most 20, no AI services.
 *
 *   npm run geo:live                       # https://blumora.at
 *   SITE_URL=https://staging.example npm run geo:live
 *
 * Prints a JSON report; exit code 1 when a check failed. Needs Node ≥ 22.18 (it imports the
 * TypeScript robots evaluation `src/lib/geo/robots-eval.ts` directly). Not part of `npm test`.
 */
const SITE = (process.env.SITE_URL || "https://blumora.at").replace(/\/$/, "");
/** Old domain – only checked against the production site. */
const OLD_HOST = SITE === "https://blumora.at" ? "https://bloomery.at" : "";
const MAX_FETCHES = 20;
const CHECK_UA = "Mozilla/5.0 (compatible; blumora-geo-live-check/1.0)";
const BOT_UA = {
  "OAI-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
  PerplexityBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
  bingbot: "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
};

let fetches = 0;
const checks = [];
const check = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), ...(detail !== undefined && { detail }) });

async function get(url, { ua = CHECK_UA, redirect = "follow" } = {}) {
  if (fetches >= MAX_FETCHES) throw new Error(`more than ${MAX_FETCHES} requests`);
  fetches += 1;
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(url, { method: "GET", redirect, headers: { "user-agent": ua, accept: "*/*" }, signal: AbortSignal.timeout(20_000) });
      const body = redirect === "manual" ? "" : await res.text();
      return { status: res.status, type: res.headers.get("content-type") || "", location: res.headers.get("location") || "", body };
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  return { status: 0, type: "", location: "", body: "", error: String(lastError?.message || lastError) };
}

const mainOf = (html) => {
  const m = /<main[\s\S]*?<\/main>/i.exec(html);
  return (m ? m[0] : html).replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ");
};
const noindex = (html) => /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html);
const ldTypes = (html) => {
  const types = new Set();
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (v) => {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === "object") { if (v["@type"]) [].concat(v["@type"]).forEach((t) => types.add(t)); Object.values(v).forEach(walk); }
      };
      walk(JSON.parse(m[1]));
    } catch { /* ignore broken blocks – reported via missing types */ }
  }
  return [...types];
};

async function main() {
  let robotsEval = null;
  try {
    robotsEval = await import("../src/lib/geo/robots-eval.ts");
  } catch (e) {
    check("setup:robots-eval", false, `Node ≥ 22.18 needed to import robots-eval.ts (${e.message})`);
  }

  // 1 robots.txt
  const robots = await get(`${SITE}/robots.txt`);
  check("robots:status", robots.status === 200, robots.status);
  if (robotsEval && robots.status === 200) {
    const { rules, sitemaps } = robotsEval.parseRobotsTxt(robots.body);
    const paths = ["/", "/llms.txt", "/llms-full.txt", "/sitemap.xml", "/en", "/lieferung", "/en/delivery", "/faq", "/en/faq"];
    const blocked = robotsEval.AI_AND_SEARCH_CRAWLERS.flatMap((bot) => paths.filter((p) => !robotsEval.isAllowed(rules, bot, p)).map((p) => `${bot} ${p}`));
    check("R-1:crawlers-allowed", blocked.length === 0, blocked.length ? blocked : undefined);
    check("R-2:sitemap", sitemaps.includes(`${SITE}/sitemap.xml`), sitemaps);
  }

  // 2–5 llms files with crawler user agents
  let llms = "";
  for (const [name, ua] of Object.entries(BOT_UA)) {
    const r = await get(`${SITE}/llms.txt`, { ua });
    check(`llms.txt:${name}`, r.status === 200 && r.type.startsWith("text/plain"), `${r.status} ${r.type}${r.error ? ` ${r.error}` : ""}`);
    if (r.status === 200) llms = r.body;
  }
  const full = await get(`${SITE}/llms-full.txt`, { ua: BOT_UA["OAI-SearchBot"] });
  check("llms-full.txt:OAI-SearchBot", full.status === 200 && full.type.startsWith("text/plain"), `${full.status} ${full.type}`);
  for (const [name, text] of [["llms.txt", llms], ["llms-full.txt", full.body]]) {
    check(`L-3:${name}:no-placeholder`, !/\[[^\]]*\](?!\()/.test(text) && !text.includes("{zahlungsarten}"));
    check(`L-3:${name}:no-old-name`, !/bloomery/i.test(text));
  }

  // Facts read from llms.txt (never hard-coded): same-day cutoffs and Vienna fees.
  const cutoffs = [...new Set([...llms.matchAll(/Bestellung bis (\d{2}:\d{2}) Uhr|sonntags bis (\d{2}:\d{2}) Uhr/g)].map((m) => m[1] || m[2]))];
  const feeLine = /Liefergebühr in Wien[^:]*: (.*)$/m.exec(llms)?.[1] ?? "";
  const fees = [...feeLine.matchAll(/(\d+,\d{2}) €/g)].map((m) => m[1]);
  check("llms.txt:facts-readable", cutoffs.length > 0 && fees.length > 0, { cutoffs, fees });

  // 6–12 main pages
  const pages = [
    { path: "/", types: ["OnlineStore"], facts: true },
    { path: "/en", types: ["OnlineStore"] },
    { path: "/lieferung", types: [], facts: true },
    { path: "/en/delivery", types: [] },
    { path: "/faq", types: ["FAQPage"], facts: true },
    { path: "/en/faq", types: ["FAQPage"] },
  ];
  const product = /\]\((https?:\/\/[^)]+\/produkt\/[^)]+)\)/.exec(llms)?.[1];
  if (product) pages.push({ path: new URL(product).pathname, types: ["Product"] });
  for (const p of pages) {
    const r = await get(`${SITE}${p.path}`);
    check(`page:${p.path}:status`, r.status === 200, r.status);
    if (r.status !== 200) continue;
    check(`page:${p.path}:indexable`, !noindex(r.body));
    const types = ldTypes(r.body);
    const missing = p.types.filter((t) => !types.includes(t));
    check(`page:${p.path}:json-ld`, missing.length === 0, missing.length ? { missing, found: types } : undefined);
    if (p.facts) {
      const text = mainOf(r.body);
      const absent = [...cutoffs, ...fees].filter((v) => !text.includes(v));
      check(`page:${p.path}:core-facts`, absent.length === 0, absent.length ? { absent } : undefined);
    }
  }

  // 13 old domain → permanent redirect
  if (OLD_HOST) {
    const r = await get(`${OLD_HOST}/llms.txt`, { redirect: "manual" });
    check("old-domain:redirect", [301, 308].includes(r.status) && r.location.startsWith(SITE), `${r.status} ${r.location}`);
  }

  const failed = checks.filter((c) => !c.ok);
  process.stdout.write(`${JSON.stringify({ site: SITE, at: new Date().toISOString(), fetches, ok: failed.length === 0, failed: failed.length, checks }, null, 2)}\n`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  process.stdout.write(`${JSON.stringify({ site: SITE, ok: false, error: String(e?.message || e), checks }, null, 2)}\n`);
  process.exit(1);
});

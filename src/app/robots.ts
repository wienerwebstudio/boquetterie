import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/cms";
import { robotsDisallowList } from "@/lib/robots-rules";

/**
 * One `*` group for every crawler – search engines and AI assistants (OAI-SearchBot, ChatGPT-User,
 * PerplexityBot, Claude, Bingbot, Googlebot …) all read the public shop. Paying customers arrive
 * via ChatGPT, so do not block them (docs/seo/GEO.md §2). Caution: a crawler with its own group
 * ignores the `*` group completely – the disallow list would have to be repeated there.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSettings();
  const base = settings.seo.siteUrl.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: robotsDisallowList() }],
    sitemap: `${base}/sitemap.xml`,
  };
}

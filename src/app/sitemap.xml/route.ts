import { loadSitemaps, SITEMAP_HEADERS } from "@/lib/sitemap-data";
import { renderSitemapIndex } from "@/lib/sitemap-entries";

/**
 * /sitemap.xml – the URL submitted in Search Console and named in robots.txt – is a sitemap
 * index; the child sitemaps per language and page type live at /sitemaps/{group}.xml.
 * Rebuilt from the live CMS content at most once per hour.
 */
export const revalidate = 3600;

export async function GET() {
  const { siteUrl, groups } = await loadSitemaps();
  return new Response(renderSitemapIndex(siteUrl, [...groups.keys()]), { headers: SITEMAP_HEADERS });
}

import { loadSitemaps, SITEMAP_HEADERS } from "@/lib/sitemap-data";
import { parseSitemapFile, renderUrlset } from "@/lib/sitemap-entries";

/** Child sitemap, e.g. /sitemaps/en-landing.xml (see src/lib/sitemap-entries.ts). */
export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const group = parseSitemapFile((await params).file);
  const entries = group ? (await loadSitemaps()).groups.get(group) : undefined;
  if (!entries) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(renderUrlset(entries), { headers: SITEMAP_HEADERS });
}

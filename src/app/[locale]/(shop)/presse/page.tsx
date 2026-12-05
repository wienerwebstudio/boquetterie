import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPageBySlug, getSettings } from "@/lib/content";
import { routes } from "@/lib/urls";
import { pageMetadata } from "@/lib/metadata";
import { JsonLd, breadcrumbLd } from "@/lib/seo";
import { CmsPage, isPlaceholderPage } from "@/components/content/cms-page";
import { isPressLocale, PRESS_SLUG } from "@/lib/press-page";
import { liveLocales } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

/**
 * Press page: facts and contact for editors (src/lib/press-page.ts). Indexed in the
 * languages it is translated into; elsewhere it shows the German text with noindex.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [page, { locale }] = await Promise.all([getPageBySlug(PRESS_SLUG), getI18n()]);
  if (!page) return {};
  return pageMetadata({
    title: page.seo.title,
    description: page.seo.description,
    path: routes.press,
    locales: liveLocales().filter(isPressLocale),
    noindex: isPlaceholderPage(page) || !isPressLocale(locale),
  });
}

export default async function PressPage() {
  const [page, settings, { m, locale }] = await Promise.all([getPageBySlug(PRESS_SLUG), getSettings(), getI18n()]);
  if (!page) notFound();
  const label = m.layout.footer.links.press;
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: m.content.homeCrumb, url: "/" }, { name: label, url: routes.press }], settings, locale)} />
      <CmsPage page={page} eyebrow={label} crumbs={[{ label }]} />
    </>
  );
}

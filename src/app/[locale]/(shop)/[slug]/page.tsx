import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { liveLocales, type Locale } from "@/i18n/config";
import Image from "next/image";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock } from "lucide-react";
import { getAllProducts, getCategories, getFaqsByIds, getLandingPageBySlug, getLandingPages, getOccasions, getSettings } from "@/lib/content";
import { landingProducts } from "@/lib/landing-products";
import { getLandingVerdicts, isListingIndexable } from "@/lib/seo/indexability-server";
import { LANDING_HREFLANG_GROUPS, landingHreflangGroup, landingLanguageAlternates } from "@/lib/landing-hreflang";
import { routes } from "@/lib/urls";
import { JsonLd, breadcrumbLd, faqLd } from "@/lib/seo";
import { cn } from "@/lib/format";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { PostalCodeCheck } from "@/components/shop/postal-code-check";
import { ParagraphBlock } from "@/components/content/prose";
import { relatedLandingPages } from "@/lib/landing-links";
import { landingParent } from "@/lib/internal-links";
import { LinkList } from "@/components/links/link-list";
import { ProductGrid } from "@/components/shop/product-grid";
import { getI18n } from "@/i18n/server";
import { TrustBar } from "@/components/home/trust-bar";
import { fmtRich } from "@/components/content/rich-text";
import { whatsappSupport } from "@/lib/social";

type Params = Promise<{ locale: string; slug: string }>;

/**
 * SEO landing pages from content/landing-pages.json (e.g. /blumenversand-wien),
 * per language (`locale`; German without prefix). Only those slugs resolve here – everything else is a 404. Real static routes
 * (/lieferung, /faq, …) take precedence over this dynamic segment.
 */
export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const pages = await getLandingPages(params.locale);
  return pages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = await getLandingPageBySlug(slug, locale);
  if (!page) return {};
  const lang = (page.locale ?? "de") as Locale;
  // hreflang to the equivalent topic pages of other languages (src/lib/landing-hreflang.ts) –
  // only those that pass the same quality gate, so the set is the same on every member.
  const group = landingHreflangGroup(lang, page.slug);
  const groupLocales = group ? liveLocales().filter((l) => LANDING_HREFLANG_GROUPS[group][l]) : [];
  const verdicts = new Map(await Promise.all([...new Set([lang, ...groupLocales])].map(async (l) => [l, await getLandingVerdicts(l)] as const)));
  const isListed = (l: Locale, s: string) => verdicts.get(l)?.get(s)?.indexable === true;
  return pageMetadata({
    title: page.seo.title, description: page.seo.description, path: `/${page.slug}`, locales: [lang],
    languages: landingLanguageAlternates(lang, page.slug, isListed, liveLocales()),
    ...(page.image && { image: { url: page.image } }),
    // Quality gate (src/lib/seo/indexability.ts): too few products, placeholder, duplicate … → noindex,follow.
    noindex: !isListed(lang, page.slug),
  });
}

export default async function LandingPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  const page = await getLandingPageBySlug(slug, locale);
  if (!page) notFound();

  const [settings, products, categories, occasions, faqs, landingPages, { m, locale: lang }] = await Promise.all([
    getSettings(), getAllProducts(), getCategories(), getOccasions(), getFaqsByIds(page.faqIds), getLandingPages(locale), getI18n(),
  ]);
  const t = m.content.landing;
  // Other languages: grouped by topic kind, delivery hub + same day of the language always included.
  const related = relatedLandingPages(landingPages, page.slug, 8, page.locale ?? "de");

  // Breadcrumb parent (delivery → /lieferung, one occasion → /anlaesse/x, roses/funeral/budget → /blumen/x),
  // only when that listing is indexable itself.
  const parentCandidate = landingParent(page, page.locale ?? "de", occasions, categories, m.layout.nav.delivery);
  const parent = parentCandidate && (!parentCandidate.listing || (await isListingIndexable(parentCandidate.listing.kind, parentCandidate.listing.slug)))
    ? parentCandidate : null;
  const f = page.productFilter;
  const list = landingProducts(f, products, categories);

  // Same trust facts and WhatsApp support as the home page – organic visitors often land here first.
  const wa = whatsappSupport(settings);

  const shopHref = f.category ? routes.category(f.category)
    : f.colors?.length ? `${routes.shop}?farbe=${f.colors.join(",")}${f.occasions?.length ? `&anlass=${f.occasions.join(",")}` : ""}`
    : f.occasions?.length === 1 ? routes.occasion(f.occasions[0])
    : f.sameDayOnly ? `${routes.shop}?sameday=1` : routes.shop;

  return (
    <div className="pb-20 lg:pb-28">
      <JsonLd data={breadcrumbLd([
        { name: m.content.homeCrumb, url: "/" },
        ...(parent ? [{ name: parent.label, url: parent.href }] : []),
        { name: page.title, url: `/${page.slug}` },
      ], settings, lang)} />
      {faqs.length > 0 && <JsonLd data={faqLd(faqs)} />}

      {/* Hero */}
      <section className="container-x pt-6 sm:pt-8">
        <Breadcrumbs items={[...(parent ? [{ label: parent.label, href: parent.href }] : []), { label: page.title }]} />
        <div className={cn("mt-6 grid grid-cols-1 items-center gap-8 sm:mt-8", page.image && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16")}>
          <div className={cn("order-2 lg:order-1", !page.image && "max-w-3xl")}>
            <p className="eyebrow mb-3">{page.title}</p>
            <h1 className="display-1 hyphens-auto text-balance break-words text-ink animate-fade-up">{page.headline}</h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-muted sm:text-lg">{page.intro}</p>
            <div className="mt-8 max-w-md">
              <PostalCodeCheck variant="inline" title={t.deliveryCheckTitle} />
            </div>
          </div>
          {page.image && (
            <div className="order-1 relative aspect-[4/3] overflow-hidden rounded-md bg-ivory-200 lg:order-2 lg:aspect-[5/4]">
              <Image src={page.image} alt="" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
            </div>
          )}
        </div>
      </section>

      {/* Trust facts from the settings (same strip as on the home page). */}
      <div className="mt-12 sm:mt-16">
        <TrustBar items={settings.trust} />
      </div>

      {/* Products */}
      {list.length > 0 && (
        <section className="container-x mt-14 border-t border-line pt-10 sm:mt-20 sm:pt-12" aria-labelledby="landing-products">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow mb-3">{t.productsEyebrow}</p>
              <h2 id="landing-products" className="display-3 text-ink">{f.sameDayOnly ? t.sameDayTitle : t.selectionTitle}</h2>
              {f.sameDayOnly && (
                <p className="mt-3 flex max-w-xl items-start gap-2 text-[14px] leading-relaxed text-ink-muted">
                  <Clock className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden />
                  <span>{t.sameDayNote}</span>
                </p>
              )}
            </div>
            <Link href={shopHref} className="group inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-forest">
              {t.viewAll} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
          {/* Below the hero: no image preloads that would compete with the hero image (LCP). */}
          <ProductGrid products={list} priorityCount={page.image ? 0 : 4} />
        </section>
      )}

      {/* Rich sections */}
      {page.sections.length > 0 && (
        <section className="container-x mt-20 lg:mt-28">
          <div className="mx-auto flex max-w-3xl flex-col gap-14 lg:gap-20">
            {page.sections.map((s, i) => (
              <Reveal key={i} as="div" className={cn("grid gap-6", s.image && "md:grid-cols-2 md:items-center md:gap-12")}>
                <div className={cn(s.image && i % 2 === 1 && "md:order-2")}>
                  {s.heading && <h2 className="display-3 text-balance text-ink">{s.heading}</h2>}
                  <div className="mt-4 flex flex-col gap-4 text-[15px] leading-relaxed text-ink-muted sm:text-base [&_a]:text-forest [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-forest-700 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                    {s.paragraphs.map((p, j) => <ParagraphBlock key={j} text={p} />)}
                  </div>
                  {s.placeholder && <p className="mt-3 text-[12px] italic text-warn">{t.placeholder}</p>}
                </div>
                {s.image && (
                  <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-ivory-200">
                    <Image src={s.image.src} alt={s.image.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
                  </div>
                )}
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="container-x mt-20 lg:mt-28" aria-labelledby="landing-faq">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
            <div>
              <p className="eyebrow mb-3">{m.content.goodToKnow}</p>
              <h2 id="landing-faq" className="display-3 text-balance text-ink">{m.content.faqTitle}</h2>
              <Link href={routes.faq} className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-forest">
                {m.content.allFaqs} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              {wa && (
                <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink-muted" data-testid="landing-whatsapp">
                  {fmtRich(wa.is247 ? m.layout.social.faqMissing247 : m.layout.social.faqMissing, {
                    link: (
                      <a href={wa.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline underline-offset-4">
                        WhatsApp<span className="sr-only"> {m.layout.social.newTab}</span>
                      </a>
                    ),
                  })}
                </p>
              )}
            </div>
            <Accordion items={faqs.map((q) => ({ id: q.id, title: q.question, content: <p>{q.answer}</p> }))} />
          </div>
        </section>
      )}

      {/* Internal links: every landing page is reachable from its neighbours. */}
      {related.length > 0 && (
        <div className="container-x mt-20 lg:mt-28">
          <div className="border-t border-line pt-10 sm:pt-12">
            <LinkList
              id="landing-related" eyebrow={t.relatedEyebrow} title={t.relatedTitle} columns={4}
              items={related.map((r) => ({ href: `/${r.slug}`, label: r.title, key: r.slug }))}
            />
          </div>
        </div>
      )}

      {/* Closing CTA */}
      <section className="container-x mt-20 lg:mt-28">
        <div className="flex flex-col items-start gap-5 rounded-lg bg-forest px-6 py-10 text-ivory sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-14 lg:py-14">
          <div>
            <p className="eyebrow text-sand">{m.content.ready}</p>
            <p className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">{t.ctaTitle}</p>
          </div>
          <Button href={shopHref} variant="light" size="lg" iconRight={<ArrowRight className="size-4" aria-hidden />}>{m.content.discoverFlowers}</Button>
        </div>
      </section>
    </div>
  );
}

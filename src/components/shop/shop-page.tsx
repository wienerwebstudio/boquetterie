import type { Category, SiteSettings } from "@/types";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { JsonLd, breadcrumbLd } from "@/lib/seo";
import { routes } from "@/lib/urls";
import { CategoryStrip } from "./category-strip";
import { ShopListing, type RawSearchParams } from "./shop-listing";
import { getI18n } from "@/i18n/server";
import Link from "@/components/ui/link";
import { ArrowRight } from "lucide-react";
import { REQUEST_ONLY_CATEGORY } from "@/lib/request-only";
import { RelatedTopics } from "@/components/links/related-topics";

/** Page body for /blumen and /blumen/[category]: compact header, collection strip, listing. */
export async function ShopPage({ category, categories, settings, searchParams }: {
  category: Category; categories: Category[]; settings: SiteSettings; searchParams: RawSearchParams;
}) {
  const { m, locale } = await getI18n();
  const isAll = category.slug === "alle";
  const pathname = routes.category(category.slug);
  const crumbs = isAll ? [{ label: m.shop.breadcrumbs.flowers }] : [{ label: m.shop.breadcrumbs.flowers, href: routes.shop }, { label: category.name }];
  return (
    <div className="container-x pb-20 pt-6 sm:pt-8 lg:pb-28">
      <JsonLd data={breadcrumbLd([{ name: m.shop.breadcrumbs.home, url: "/" }, { name: m.shop.breadcrumbs.flowers, url: routes.shop }, ...(isAll ? [] : [{ name: category.name, url: pathname }])], settings, locale)} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-6 max-w-3xl sm:mt-8">
        <p className="eyebrow mb-3">{isAll ? m.shop.listing.allBouquets : m.shop.listing.collection}</p>
        <h1 className="display-2 text-balance text-ink animate-fade-up">{category.headline}</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-muted sm:text-base">{category.intro}</p>
        {category.slug === REQUEST_ONLY_CATEGORY && (
          <p className="mt-4 rounded-md border border-line bg-ivory-100 px-4 py-3 text-[14px] text-ink" data-testid="request-only-note">
            <span className="font-semibold">{m.product.requestOnly.instantTitle}</span>{" "}
            <span className="text-ink-muted">{m.product.requestOnly.instantText}</span>{" "}
            <Link href={routes.shop} className="inline-flex items-center gap-1 font-semibold text-forest underline-offset-4 hover:underline">{m.product.requestOnly.instantCta} <ArrowRight className="size-3.5" aria-hidden /></Link>
          </p>
        )}
      </header>
      <CategoryStrip categories={categories} active={category.slug} className="mt-7 sm:mt-8" />
      <div className="mt-8 border-t border-line pt-8 sm:mt-10 sm:pt-10">
        <ShopListing searchParams={searchParams} pathname={pathname} fixed={{ category: category.slug }} />
      </div>
      {/* Topic pages that fit this collection (e.g. Rosen → "Rosen liefern"); not on "alle". */}
      {!isAll && <RelatedTopics kind="category" slug={category.slug} contained className="mt-16 lg:mt-20" />}
    </div>
  );
}

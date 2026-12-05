import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getCategoryBySlug, getSettings } from "@/lib/content";
import { isListingIndexable } from "@/lib/seo/indexability-server";
import { pageMetadata } from "@/lib/metadata";
import { hasFilterParams } from "@/lib/shop-filters";
import { routes } from "@/lib/urls";
import { ShopPage } from "@/components/shop/shop-page";
import type { RawSearchParams } from "@/components/shop/shop-listing";

type Params = Promise<{ category: string }>;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.filter((c) => c.slug !== "alle").map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Promise<RawSearchParams> }): Promise<Metadata> {
  const { category: slug } = await params;
  const [category, sp, indexable] = await Promise.all([getCategoryBySlug(slug), searchParams, isListingIndexable("category", slug)]);
  if (!category) return {};
  // Thin listings (fewer than MIN_PRODUCTS orderable products, e.g. "Bestseller" before there are
  // any – src/lib/seo/indexability.ts) and filtered variants stay out of the index.
  return pageMetadata({
    title: category.seo.title,
    description: category.seo.description,
    path: routes.category(category.slug),
    ...(category.image && { image: { url: category.image } }),
    noindex: !indexable || hasFilterParams(sp),
  });
}

export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<RawSearchParams> }) {
  const { category: slug } = await params;
  const [sp, categories, settings] = await Promise.all([searchParams, getCategories(), getSettings()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return <ShopPage category={category} categories={categories} settings={settings} searchParams={sp} />;
}

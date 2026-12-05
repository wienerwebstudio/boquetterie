import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";
import { getAllProducts, getCategories, getExtras, getProductBySlug, getReviews, getSettings } from "@/lib/content";
import { primaryImage } from "@/lib/catalog";
import { JsonLd, breadcrumbLd, productLd } from "@/lib/seo";
import { routes } from "@/lib/urls";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductHero } from "@/components/product/product-hero";
import { ProductDetails } from "@/components/product/details";
import { ProductReviews } from "@/components/product/reviews";
import { RelatedProducts, pickRelated } from "@/components/product/related";
import { ColorSiblings } from "@/components/product/color-siblings";
import { ProductContextLinks } from "@/components/product/context-links";
import { colorSiblings } from "@/lib/internal-links";
import { getI18n } from "@/i18n/server";

type Params = { params: Promise<{ slug: string }> };

// productLd works out sale state (StrikethroughPrice, priceValidUntil) and availability at render
// time: refresh hourly, the same cadence as the Merchant feed and the sitemap, so ended sales or
// sold-out sizes never stay in the markup until the next admin save or deploy.
export const revalidate = 3600;

export async function generateStaticParams() {
  const products = await getAllProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: (await getI18n()).m.product.notFound };
  const image = primaryImage(product);
  return pageMetadata({
    title: product.seo.title, description: product.seo.description, path: routes.product(product.slug),
    image: { url: image.src, alt: image.alt },
  });
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [extras, settings, allReviews, allProducts, categories, { m, locale }] = await Promise.all([
    getExtras(), getSettings(), getReviews(), getAllProducts(), getCategories(), getI18n(),
  ]);
  const category = categories.find((c) => c.slug === product.category) ?? null;
  const reviews = allReviews.filter((r) => r.productSlug === product.slug);
  const related = pickRelated(allProducts, product);
  const siblings = colorSiblings(allProducts, product);

  const crumbs = [
    { label: m.shop.breadcrumbs.flowers, href: routes.shop },
    ...(category ? [{ label: category.name, href: routes.category(category.slug) }] : []),
    { label: product.name },
  ];

  return (
    <>
      {/* aggregateRating only from the reviews rendered below (ProductReviews shows the same average). */}
      <JsonLd data={productLd(product, settings, { locale, reviews })} />
      <JsonLd data={breadcrumbLd([{ name: m.shop.breadcrumbs.home, url: "/" }, ...crumbs.map((c) => ({ name: c.label, url: c.href ?? routes.product(product.slug) }))], settings, locale)} />

      <div className="container-x pt-4 sm:pt-6">
        <Breadcrumbs items={crumbs} />
        <div className="mt-5 sm:mt-8">
          <ProductHero product={product} extras={extras} greetingCard={settings.greetingCard} />
        </div>
        {/* Same line in other colours (e.g. Trauerbukett Rot → Rosa, Weiß …). */}
        <ColorSiblings products={siblings} />
      </div>

      <ProductDetails product={product} />
      {/* Occasions of the product and matching delivery options (same day, funeral, hospital …). */}
      <ProductContextLinks product={product} />
      <ProductReviews reviews={reviews} productName={product.name} />
      <RelatedProducts products={related} />
    </>
  );
}

import type { Product } from "@/types";
import { Section, SectionHeading } from "@/components/ui/section";
import { ProductCard } from "@/components/shop/product-card";
import { routes } from "@/lib/urls";
import { REQUEST_ONLY_CATEGORY } from "@/lib/request-only";
import { getI18n } from "@/i18n/server";

/** Homepage: a few bouquets "auf Bestellung", clearly marked, below the shop – the main list stays "order now". */
export async function RequestOnlyTeaser({ products }: { products: Product[] }) {
  if (!products.length) return null;
  const { m } = await getI18n();
  const t = m.home.requestOnly;
  return (
    <Section id="auf-bestellung">
      <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.text} link={{ label: t.link, href: routes.category(REQUEST_ONLY_CATEGORY) }} />
      <ul className="-mx-5 flex snap-x snap-mandatory scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 scrollbar-none sm:-mx-8 sm:scroll-pl-8 sm:px-8 md:mx-0 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-10 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
        {products.map((p) => (
          <li key={p.id} className="w-[78vw] shrink-0 snap-start sm:w-[46vw] md:w-auto">
            <ProductCard product={p} sizesAttr="(min-width: 1440px) 320px, (min-width: 1024px) 23vw, (min-width: 768px) 46vw, 78vw" />
          </li>
        ))}
      </ul>
    </Section>
  );
}

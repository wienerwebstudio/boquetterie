import Link from "@/components/ui/link";
import type { Product } from "@/types";
import { getLandingPages, getOccasions, getSettings } from "@/lib/content";
import { getLandingVerdicts, isListingIndexable } from "@/lib/seo/indexability-server";
import { deliveryOptionLinks, productOccasionLinks } from "@/lib/internal-links";
import { LinkList } from "@/components/links/link-list";
import { getI18n } from "@/i18n/server";

/**
 * Below the product details: "Passt zu diesen Anlässen" (the product's own occasions, only
 * indexable occasion pages) and "Passende Lieferoptionen" (same-day / funeral / hospital /
 * weekend topic page of the language where it fits, plus /lieferung). Anchors are translated
 * occasion names and topic page titles – no promise is written here.
 */
export async function ProductContextLinks({ product }: { product: Product }) {
  const { m, locale } = await getI18n();
  const [occasions, settings, pages, verdicts] = await Promise.all([getOccasions(), getSettings(), getLandingPages(locale), getLandingVerdicts(locale)]);

  // Thin occasion listings (noindex, e.g. Geburt/Hochzeit today) get no link from here.
  const indexable = await Promise.all(occasions.map((o) => isListingIndexable("occasion", o.slug)));
  const occasionLinks = productOccasionLinks(product, occasions.filter((_, i) => indexable[i]));
  const delivery = deliveryOptionLinks({
    product, locale, sameDayEnabled: settings.sameDayEnabled, deliveryLabel: m.layout.nav.delivery,
    pages: pages.filter((p) => verdicts.get(p.slug)?.indexable),
  });

  const t = m.product.links;
  return (
    <section className="container-x pb-16 lg:pb-24" aria-label={m.content.landing.relatedEyebrow} data-testid="product-context-links">
      <div className="grid gap-12 border-t border-line pt-10 sm:pt-12 lg:grid-cols-2 lg:gap-16">
        {occasionLinks.length > 0 && (
          <nav aria-labelledby="product-occasions">
            <h2 id="product-occasions" className="display-3 text-balance text-ink">{t.occasions}</h2>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {occasionLinks.map((o) => (
                <li key={o.key}>
                  <Link href={o.href} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[14px] text-ink transition-colors hover:border-forest hover:text-forest">
                    {o.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <LinkList id="product-delivery-options" title={t.delivery} items={delivery} columns={1} />
      </div>
    </section>
  );
}

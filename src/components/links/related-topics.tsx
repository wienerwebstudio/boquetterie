import { getAllProducts, getCategories, getLandingPages, getOccasions, getSettings } from "@/lib/content";
import { getLandingVerdicts, isListingIndexable } from "@/lib/seo/indexability-server";
import {
  categoryCounterpart, landingLinksForCategory, landingLinksForOccasion, occasionCounterpart, withCounterpart,
} from "@/lib/internal-links";
import { getLocalNow } from "@/lib/delivery";
import { getI18n } from "@/i18n/server";
import { LinkList } from "./link-list";
import { cn } from "@/lib/format";

/**
 * "Weitere Anlässe & Themen" on an occasion or category page: the topic pages of the language
 * that fit this listing (src/lib/internal-links.ts) plus, where an occasion and a category are
 * practically the same listing (trauer ↔ trauer), a link to the other one. Max 4 links, only
 * pages that pass the indexability gate, seasonal pages only in their window (Vienna date).
 * Renders nothing when nothing fits.
 */
export async function RelatedTopics({ kind, slug, className, contained = false }: {
  kind: "occasion" | "category"; slug: string; className?: string;
  /** Already inside a `container-x` (category pages) – no second container. */
  contained?: boolean;
}) {
  const { m, locale } = await getI18n();
  const [pages, verdicts, settings, products, occasions, categories] = await Promise.all([
    getLandingPages(locale), getLandingVerdicts(locale), getSettings(), getAllProducts(), getOccasions(), getCategories(),
  ]);
  const today = getLocalNow(settings.timezone).date;
  const indexable = pages.filter((p) => verdicts.get(p.slug)?.indexable);

  const topics = kind === "occasion"
    ? landingLinksForOccasion(indexable, slug, locale, today)
    : landingLinksForCategory(indexable, slug, locale, today);
  const counterpart = kind === "occasion" ? occasionCounterpart(products, categories, slug) : categoryCounterpart(products, occasions, slug);
  // Never hand link equity to a thin (noindex) listing.
  const counterpartOk = counterpart ? await isListingIndexable(kind === "occasion" ? "category" : "occasion", counterpart.slug) : false;
  const items = withCounterpart(topics, counterpart && counterpartOk ? { href: counterpart.href, label: counterpart.label, key: counterpart.key } : null);
  if (!items.length) return null;

  const t = m.content.landing;
  return (
    <div className={cn(!contained && "container-x", className)}>
      <div className="border-t border-line pt-10 sm:pt-12">
        <LinkList id={`${kind}-topics`} eyebrow={t.relatedEyebrow} title={t.relatedTitle} items={items} columns={4} testId="related-topics" />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { isPricePending, listGroup } from "@/lib/catalog";
import { getI18n } from "@/i18n/server";
import {
  getSettings, getHomepage, getOccasions, getCategories, getProductsBySlugs, getAllProducts,
  getReviews, getFaqsByIds, getSubscription,
} from "@/lib/content";
import { JsonLd, organizationLd } from "@/lib/seo";
import { getDeliveryZones } from "@/lib/content";

/** Re-render every 5 minutes so the time-based "Heute lieferbar" badge stays honest. */
export const revalidate = 300;
import { Hero } from "@/components/home/hero";
import { TrustBar } from "@/components/home/trust-bar";
import { OccasionGrid } from "@/components/home/occasion-grid";
import { GiftFinderEntry } from "@/components/home/gift-finder-entry";
import { Bestsellers } from "@/components/home/bestsellers";
import { Collections } from "@/components/home/collections";
import { HowItWorks } from "@/components/home/how-it-works";
import { Seasonal } from "@/components/home/seasonal";
import { RequestOnlyTeaser } from "@/components/home/request-only-teaser";
import { SaleBanner } from "@/components/home/sale-banner";
import { saleSummary } from "@/lib/sale";
import { getLocalNow } from "@/lib/delivery";
import { Editorial } from "@/components/home/editorial";
import { SubscriptionTeaser } from "@/components/home/subscription-teaser";
import { Reviews } from "@/components/home/reviews";
import { FaqTeaser } from "@/components/home/faq-teaser";
import { Newsletter } from "@/components/home/newsletter";
import { InstagramFollow } from "@/components/content/instagram-follow";
import { profileLinks, whatsappSupport } from "@/lib/social";
import { ConfiguratorTeaser } from "@/components/configurator/configurator-teaser";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return pageMetadata({ title: settings.seo.defaultTitle, absoluteTitle: true, description: settings.seo.defaultDescription, path: "/" });
}

export default async function HomePage() {
  const [settings, home, occasions, categories, reviews, subscription, { m, fmt, price }] = await Promise.all([
    getSettings(), getHomepage(), getOccasions(), getCategories(), getReviews(), getSubscription(), getI18n(),
  ]);
  const [bestsellers, seasonalProducts, faqs, zones, allProducts] = await Promise.all([
    getProductsBySlugs(home.bestsellers.productSlugs),
    getProductsBySlugs(home.seasonal.productSlugs),
    getFaqsByIds(home.faq.ids),
    getDeliveryZones(),
    getAllProducts(),
  ]);
  // Hero facts are derived from live data, so they can't drift from the catalog or the zones.
  // "Sträuße ab …": bouquets only – no wreaths (Advent/Christmas), potted plants or funeral pieces.
  const priced = allProducts.filter((p) => p.active && !isPricePending(p) && listGroup(p) === 0 && p.category !== "advent");
  const activeZones = zones.filter((z) => z.active);
  const heroFacts = [
    ...(priced.length ? [fmt(m.home.heroFacts.bouquetsFrom, { price: price(Math.min(...priced.map((p) => p.basePrice))) })] : []),
    ...(activeZones.length && activeZones.every((z) => z.region === "Wien") ? [m.home.heroFacts.allOfVienna] : []),
    ...(settings.greetingCard.enabled === true && settings.greetingCard.freeCardIncluded ? [m.home.heroFacts.greetingCardIncluded] : []),
  ];
  // "rund um die Uhr" only when the owners say the chat is staffed 24/7.
  const wa = whatsappSupport(settings);
  const heroWhatsapp = wa ? { href: wa.href, label: wa.is247 ? m.layout.social.whatsappSupport247 : m.layout.social.whatsappSupport, newTab: m.layout.social.newTab } : undefined;
  const instagram = profileLinks(settings).find((p) => p.key === "instagram")?.href ?? null;

  const pick = <T extends { slug: string }>(slugs: string[], all: T[]) =>
    slugs.map((s) => all.find((x) => x.slug === s)).filter((x): x is T => Boolean(x));

  const homeOccasions = pick(home.occasions.slugs, occasions).slice(0, 6);
  const homeCollections = pick(home.collections.slugs, categories);
  // Every review, newest first – the homepage row scrolls sideways down to the oldest one.
  const homeReviews = [...reviews].sort((a, b) => b.date.localeCompare(a.date));
  const showSubscription = settings.subscriptionEnabled && subscription.enabled;

  return (
    <>
      <JsonLd data={organizationLd(settings)} />
      <SaleBanner sale={saleSummary(allProducts, getLocalNow(settings.timezone).date)} />
      <Hero hero={home.hero} facts={heroFacts} whatsapp={heroWhatsapp} />
      <TrustBar items={settings.trust} />
      {/* Products first: what it costs and what it looks like belongs right under the hero. */}
      <Bestsellers content={home.bestsellers} products={bestsellers.slice(0, 8)} />
      <OccasionGrid content={home.occasions} occasions={homeOccasions} />
      <GiftFinderEntry />
      <ConfiguratorTeaser />
      <Collections content={home.collections} categories={homeCollections} />
      <RequestOnlyTeaser products={allProducts.filter((p) => p.active && p.requestOnly).sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)).slice(0, 4)} />
      <Seasonal content={home.seasonal} products={seasonalProducts.slice(0, 3)} />
      <HowItWorks content={home.howItWorks} />
      <Editorial content={home.editorial} />
      {showSubscription && <SubscriptionTeaser content={home.subscription} config={subscription} />}
      <Reviews content={home.reviews} reviews={homeReviews} />
      <FaqTeaser content={home.faq} faqs={faqs} />
      {settings.newsletterEnabled && <Newsletter content={home.newsletter} />}
      <InstagramFollow href={instagram} />
    </>
  );
}

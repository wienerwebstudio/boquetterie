/**
 * Topic table for internal links: which topic page of which language serves which theme.
 *
 * Code instead of a content field: no Postgres migration is needed, and a typo shows up in
 * tests/unit/internal-links.test.ts (every slug must exist in content/landing-pages*.json).
 * The language-spanning topics come from the hreflang table (src/lib/landing-hreflang.ts), so the
 * same slug list is never maintained twice; German-only themes (weekend, birthday, seasons …) are
 * added here. Pages created in the admin that are not listed still work – they simply get no
 * topic-based links until they are added.
 *
 * Season windows are calendar assumptions (inclusive, MM-DD, may wrap the year end), not company
 * facts. They only decide WHEN a seasonal page is suggested in a link module; the pages themselves
 * stay indexable all year.
 *
 * Pure (no I/O) – used by src/lib/internal-links.ts and src/lib/landing-links.ts.
 */
import type { Locale } from "@/i18n/config";
import type { LandingPage } from "@/types";
import { LANDING_HREFLANG_GROUPS } from "@/lib/landing-hreflang";

export type LandingTopic =
  | keyof typeof LANDING_HREFLANG_GROUPS
  | "weekend" | "evening" | "free-delivery" | "anonymous" | "birthday" | "budget" | "corporate"
  | "galentines" | "womens-day" | "easter" | "mothers-day" | "care-day" | "fathers-day" | "school-end"
  | "friendship-day" | "autumn" | "advent" | "nikolo" | "christmas" | "christmas-party" | "new-year";

/**
 * - delivery: how/when delivery works (hub, same day, weekend …) – never suggested on product listings
 * - product: a kind of product (roses, funeral, budget)
 * - place: a delivery address type (hotel, hospital)
 * - business: gifts for companies
 * - occasion: a day, an occasion or a recipient
 */
export type TopicKind = "delivery" | "product" | "place" | "business" | "occasion";

export interface TopicDef {
  kind: TopicKind;
  slugs: Partial<Record<Locale, string>>;
  /** Inclusive window "MM-DD"; `from` > `to` wraps the year end. Missing = all year. */
  season?: { from: string; to: string };
  /** Shop listings this topic page is the counterpart of – it is linked first from there. */
  listings?: { occasions?: string[]; categories?: string[] };
}

const G = LANDING_HREFLANG_GROUPS;

export const LANDING_TOPICS: Record<LandingTopic, TopicDef> = {
  delivery: { kind: "delivery", slugs: G.delivery },
  "same-day": { kind: "delivery", slugs: G["same-day"] },
  "from-abroad": { kind: "delivery", slugs: G["from-abroad"] },
  florist: { kind: "delivery", slugs: G.florist },
  weekend: { kind: "delivery", slugs: { de: "blumen-am-wochenende-liefern" } },
  evening: { kind: "delivery", slugs: { de: "blumen-am-abend-liefern" } },
  "free-delivery": { kind: "delivery", slugs: { de: "gratis-blumenlieferung-wien" } },
  anonymous: { kind: "delivery", slugs: { de: "blumen-anonym-verschicken" } },

  roses: { kind: "product", slugs: G.roses, listings: { categories: ["rosen"] } },
  funeral: { kind: "product", slugs: G.funeral, listings: { occasions: ["trauer"], categories: ["trauer"] } },
  budget: { kind: "product", slugs: { de: "guenstige-blumen-wien" }, listings: { categories: ["unter-40"] } },

  hospital: { kind: "place", slugs: G.hospital, listings: { occasions: ["gute-besserung"] } },
  hotel: { kind: "place", slugs: G.hotel },
  corporate: { kind: "business", slugs: { de: "blumen-ins-buero-liefern", en: "corporate-flowers-vienna" } },

  birthday: { kind: "occasion", slugs: { de: "blumen-zum-geburtstag" }, listings: { occasions: ["geburtstag"] } },
  valentines: { kind: "occasion", slugs: G.valentines, season: { from: "01-20", to: "02-14" }, listings: { occasions: ["liebe"] } },
  galentines: { kind: "occasion", slugs: { de: "galentinstag" }, season: { from: "01-20", to: "02-13" } },
  "womens-day": { kind: "occasion", slugs: { de: "weltfrauentag-blumen" }, season: { from: "02-15", to: "03-08" } },
  // Easter moves (22 March – 25 April): generous window.
  easter: { kind: "occasion", slugs: { de: "ostern-blumen" }, season: { from: "03-10", to: "04-25" } },
  // Austria: second Sunday in May (8–14 May).
  "mothers-day": { kind: "occasion", slugs: { de: "muttertag-blumen-wien", en: "mothers-day-flowers-vienna" }, season: { from: "04-20", to: "05-14" } },
  "care-day": { kind: "occasion", slugs: { de: "tag-der-pflege-blumen" }, season: { from: "04-28", to: "05-12" } },
  // Austria: second Sunday in June (8–14 June).
  "fathers-day": { kind: "occasion", slugs: { de: "vatertag-blumen" }, season: { from: "05-25", to: "06-14" } },
  "school-end": { kind: "occasion", slugs: { de: "blumen-zum-schulschluss" }, season: { from: "06-01", to: "07-10" } },
  "friendship-day": { kind: "occasion", slugs: { de: "tag-der-freundschaft" }, season: { from: "07-10", to: "07-30" } },
  autumn: { kind: "occasion", slugs: { de: "herbststraeusse" }, season: { from: "09-01", to: "11-15" } },
  advent: { kind: "occasion", slugs: { de: "adventskranz-liefern-wien" }, season: { from: "11-10", to: "12-24" }, listings: { categories: ["advent"] } },
  nikolo: { kind: "occasion", slugs: { de: "nikolo-blumen" }, season: { from: "11-20", to: "12-06" } },
  christmas: { kind: "occasion", slugs: { de: "blumen-zu-weihnachten" }, season: { from: "12-01", to: "12-24" }, listings: { categories: ["advent"] } },
  "christmas-party": { kind: "occasion", slugs: { de: "weihnachtsfeier-blumen" }, season: { from: "11-15", to: "12-23" } },
  "new-year": { kind: "occasion", slugs: { de: "silvester-neujahr-blumen" }, season: { from: "12-15", to: "12-31" } },
};

const TOPIC_IDS = Object.keys(LANDING_TOPICS) as LandingTopic[];

/** The topic of a topic page (by language and slug), or `null`. */
export function topicOf(locale: string, slug: string): LandingTopic | null {
  return TOPIC_IDS.find((id) => LANDING_TOPICS[id].slugs[locale as Locale] === slug) ?? null;
}

/** Slug of the topic's page in that language, or `undefined`. */
export function topicSlug(topic: LandingTopic, locale: string): string | undefined {
  return LANDING_TOPICS[topic].slugs[locale as Locale];
}

/** The topic's page among `pages` (only pages that exist), or `undefined`. */
export function topicPage(pages: LandingPage[], topic: LandingTopic, locale: string): LandingPage | undefined {
  const slug = topicSlug(topic, locale);
  return slug ? pages.find((p) => p.slug === slug) : undefined;
}

/** Is `today` (YYYY-MM-DD or MM-DD) inside the window? Missing window = always. */
export function inWindow(season: TopicDef["season"], today: string): boolean {
  if (!season) return true;
  const md = today.slice(-5);
  return season.from <= season.to ? md >= season.from && md <= season.to : md >= season.from || md <= season.to;
}

/** Is the topic in season on `today` (YYYY-MM-DD)? Topics without a window always are. */
export function inSeason(topic: LandingTopic, today: string): boolean {
  return inWindow(LANDING_TOPICS[topic].season, today);
}

/** Topics with a season window, in calendar order of their start. */
export const SEASONAL_TOPICS: LandingTopic[] = TOPIC_IDS.filter((id) => LANDING_TOPICS[id].season);

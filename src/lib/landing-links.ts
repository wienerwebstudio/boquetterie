import type { LandingPage } from "@/types";
import { LANDING_TOPICS, topicOf, topicPage, type TopicKind } from "@/lib/landing-topics";

/**
 * Groups for the "Weitere Anlässe & Themen" links under every landing page, so each
 * landing page is reachable through ordinary links (not only through the sitemap).
 * Landing pages created in the admin that are not listed here form the group "weitere".
 */
export const LANDING_GROUPS: { id: string; label: string; slugs: string[] }[] = [
  {
    id: "anlaesse",
    label: "Feste & Anlässe",
    slugs: [
      "blumen-zum-geburtstag", "valentinstag-blumen-wien", "galentinstag", "weltfrauentag-blumen", "ostern-blumen",
      "muttertag-blumen-wien", "tag-der-pflege-blumen", "vatertag-blumen", "blumen-zum-schulschluss", "danke-kindergarten",
      "tag-der-freundschaft", "herbststraeusse", "adventskranz-liefern-wien", "nikolo-blumen", "blumen-zu-weihnachten",
      "weihnachtsfeier-blumen", "silvester-neujahr-blumen",
    ],
  },
  {
    id: "fuer-wen",
    label: "Für wen",
    slugs: [
      "blumen-fuer-mama", "blumen-fuer-oma", "blumen-fuer-die-freundin", "blumen-fuer-die-ehefrau", "blumen-fuer-maenner",
      "blumen-fuer-die-beste-freundin", "blumen-fuer-die-schwester", "blumen-fuer-kollegen", "blumen-fuer-den-chef",
      "blumen-fuer-die-lehrerin", "blumen-fuer-aerzte-und-praxisteam", "blumen-fuer-die-nachbarin",
    ],
  },
  {
    id: "firmen",
    label: "Für Firmen",
    slugs: ["mitarbeitergeschenke-blumen", "kundengeschenke-blumen", "blumen-ins-buero-liefern", "blumen-zur-eroeffnung", "blumen-ins-hotel-liefern-wien"],
  },
  {
    id: "lieferung",
    label: "Lieferung & Preis",
    slugs: [
      "blumenversand-wien", "blumen-heute-liefern-wien", "blumen-am-abend-liefern", "blumen-am-wochenende-liefern",
      "gratis-blumenlieferung-wien", "guenstige-blumen-wien", "blumen-anonym-verschicken", "rosen-liefern",
      "blumen-ins-krankenhaus-liefern-wien",
    ],
  },
];

const OTHER_GROUP = "weitere";

export function landingGroupOf(slug: string) {
  return LANDING_GROUPS.find((g) => g.slugs.includes(slug))?.id ?? OTHER_GROUP;
}

/** Kind of a topic page: topic table first, then the German link groups, otherwise "occasion". */
export function pageKind(locale: string, slug: string): TopicKind {
  const topic = topicOf(locale, slug);
  if (topic) return LANDING_TOPICS[topic].kind;
  if (locale === "de") {
    const group = landingGroupOf(slug);
    if (group === "lieferung") return "delivery";
    if (group === "firmen") return "business";
  }
  return "occasion";
}

/** Link groups of other languages: by kind (src/lib/landing-topics.ts), in this order. */
const KIND_GROUPS: TopicKind[] = ["delivery", "product", "place", "business", "occasion"];

/**
 * Up to `count` other landing pages: first the following pages of the same group (cyclic,
 * so every page of a group is linked from its neighbours), then one page per other group in
 * turn. Deterministic – the same page always links to the same pages.
 *
 * German: groups from LANDING_GROUPS (unchanged behaviour). Other languages (`locale` given):
 * groups by topic kind, and every page links the delivery hub and the same-day page of its
 * language first (unless it is one of them), so link equity flows to the two core pages instead
 * of circling in one ring.
 */
export function relatedLandingPages(pages: LandingPage[], slug: string, count = 8, locale = "de"): LandingPage[] {
  if (locale === "de") return ringLinks(pages, slug, count, [...LANDING_GROUPS.map((g) => g.id), OTHER_GROUP], landingGroupOf);
  const base = ringLinks(pages, slug, count, KIND_GROUPS, (s) => pageKind(locale, s));
  const core = (["delivery", "same-day"] as const)
    .map((t) => topicPage(pages, t, locale))
    .filter((p): p is LandingPage => p !== undefined && p.slug !== slug);
  return [...core, ...base.filter((p) => !core.includes(p))].slice(0, count);
}

function ringLinks(pages: LandingPage[], slug: string, count: number, groupIds: string[], groupOf: (slug: string) => string): LandingPage[] {
  const byGroup = new Map(groupIds.map((id) => [id, pages.filter((p) => groupOf(p.slug) === id)]));
  const own = groupOf(slug);
  const ownPages = byGroup.get(own) ?? [];
  const at = Math.max(0, ownPages.findIndex((p) => p.slug === slug));

  // Leave room for at least two pages from other groups.
  const sameMax = Math.max(0, count - 2);
  const picked: LandingPage[] = [];
  for (let i = 1; i < ownPages.length && picked.length < sameMax; i++) picked.push(ownPages[(at + i) % ownPages.length]);

  const others = groupIds.filter((id) => id !== own).map((id) => byGroup.get(id) ?? []).filter((list) => list.length > 0);
  for (let round = 0; picked.length < count && others.some((list) => round < list.length); round++) {
    for (const list of others) {
      if (picked.length >= count) break;
      if (round >= list.length) continue;
      const page = list[(at + round) % list.length];
      if (!picked.includes(page)) picked.push(page);
    }
  }
  return picked.filter((p) => p.slug !== slug).slice(0, count);
}

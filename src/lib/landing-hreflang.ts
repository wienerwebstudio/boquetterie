/**
 * hreflang between topic pages of different languages that serve the same search intent.
 *
 * Topic pages are written per language (content/landing-pages-{locale}.json), not translated,
 * so by default they carry no hreflang. A few of them are equivalents nonetheless – the delivery
 * hub, same day, sending from abroad, florist, roses, funeral, Valentine's Day, hospital and
 * hotel – and Google allows hreflang between equivalent pages that are not word-for-word
 * translations. This table links them, so a searcher gets the version in their language.
 *
 * Fixed table instead of an admin field: the mapping is an SEO decision checked slug by slug
 * (docs/seo/INTERNATIONAL.md, section 6), and pages that do not exist, are switched off or fail
 * the indexability gate are skipped at runtime – so renaming or deleting a page in the admin
 * never produces a broken hreflang link. Culture-specific days (Mother's Day differs by country,
 * name days, national holidays) are deliberately not grouped.
 *
 * Pure – used by the topic page's metadata and by the sitemap; tested in
 * tests/unit/landing-hreflang.test.ts.
 */
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";

export type LandingHreflangGroup =
  | "delivery" | "from-abroad" | "florist" | "same-day" | "roses" | "funeral" | "valentines" | "hospital" | "hotel";

export const LANDING_HREFLANG_GROUPS: Record<LandingHreflangGroup, Partial<Record<Locale, string>>> = {
  delivery: {
    de: "blumenversand-wien", en: "send-flowers-vienna", tr: "viyanaya-cicek-gonder", bks: "dostava-cvijeca-bec",
    uk: "dostavka-kvitiv-viden", ru: "dostavka-cvetov-vena", pl: "dostawa-kwiatow-wieden", ro: "livrare-flori-viena",
    hu: "viragkuldes-becs", ar: "tawsil-ward-vienna", bg: "dostavka-na-tsvetya-viena", fa: "ersal-gol-dar-vien",
    sk: "dorucenie-kvetov-viden", it: "consegna-fiori-vienna", fr: "livraison-fleurs-vienne", es: "enviar-flores-viena",
    ce: "venakh-zezagash-dakhachor", sq: "dergo-lule-ne-vjene", sv: "skicka-blommor-till-wien", no: "send-blomster-til-wien",
    da: "send-blomster-til-wien", fi: "laheta-kukkia-wieniin", nl: "bloemen-versturen-wenen", cs: "rozvoz-kvetin-viden",
    sl: "dostava-roz-dunaj",
  },
  // No German page: German-speaking senders abroad use the German delivery hub.
  "from-abroad": {
    en: "send-flowers-from-abroad", tr: "turkiyeden-viyanaya-cicek-gonder", bks: "slanje-cvijeca-u-bec",
    uk: "kvity-z-ukrainy-do-vidnia", ru: "cvety-v-venu-iz-za-rubezha", pl: "kwiaty-z-polski-do-wiednia",
    ro: "flori-din-romania-la-viena", hu: "viragkuldes-magyarorszagrol-becsbe", ar: "irsal-ward-ila-vienna",
    bg: "tsvetya-ot-balgariya-do-viena", fa: "ersal-gol-be-vien-az-kharej", sk: "kvety-zo-slovenska-do-viedne",
    it: "inviare-fiori-a-vienna", fr: "envoyer-fleurs-vienne", es: "enviar-flores-desde-espana-latinoamerica",
    ce: "nokhchiychura-vene-zezagash", sq: "lule-ne-vjene-nga-shqiperia-kosova", sv: "skicka-blommor-fran-sverige",
    no: "send-blomster-fra-norge-til-wien", da: "send-blomster-fra-danmark-til-wien", fi: "kukat-suomesta-wieniin",
    nl: "bloemen-vanuit-nederland-en-belgie", cs: "kvetiny-z-ceska-do-vidne", sl: "roze-iz-slovenije-na-dunaj",
  },
  florist: {
    en: "florist-vienna", tr: "viyana-cicekci", bks: "cvjecara-bec", uk: "kvitkova-kramnytsia-viden",
    ru: "cvetochnyj-magazin-vena", pl: "kwiaciarnia-wieden", ro: "florarie-viena", hu: "viragbolt-becs",
    ar: "mahal-ward-vienna", bg: "tsvetarski-magazin-viena", fa: "gol-forushi-vien", sk: "kvetinarstvo-viden",
    it: "fiorista-vienna", fr: "fleuriste-vienne", es: "floristeria-viena", ce: "venakh-zezagiyn-tuka",
    sq: "florist-ne-vjene", sv: "florist-i-wien", no: "blomsterbutikk-i-wien", da: "blomsterhandler-wien",
    fi: "kukkakauppa-wien", nl: "bloemist-wenen", cs: "kvetinarstvi-viden", sl: "cvetlicarna-dunaj",
  },
  "same-day": {
    de: "blumen-heute-liefern-wien", en: "same-day-flower-delivery-vienna", tr: "viyana-ayni-gun-cicek-teslimati",
    bks: "dostava-cvijeca-isti-dan", uk: "dostavka-kvitiv-u-den-zamovlennia", ru: "dostavka-cvetov-v-den-zakaza",
    pl: "dostawa-tego-samego-dnia-wieden", ro: "livrare-flori-aceeasi-zi-viena", hu: "aznapi-viragkuldes-becs",
    ar: "tawsil-ward-nafs-alyawm", bg: "dostavka-v-sashtiya-den-viena", fa: "ersal-gol-haman-ruz-vien",
    sk: "kvety-v-ten-isty-den", it: "consegna-fiori-in-giornata-vienna", fr: "livraison-fleurs-jour-meme-vienne",
    es: "flores-en-el-dia-viena", ce: "tsu-diynakh-zezagash-dakhachor", sq: "lule-sot-ne-vjene",
    sv: "blommor-samma-dag-wien", no: "blomster-levert-i-dag-wien", da: "blomster-levering-i-dag-wien",
    fi: "kukat-samana-paivana-wien", nl: "bloemen-vandaag-bezorgd-wenen", cs: "kvetiny-jeste-dnes-viden",
    sl: "dostava-roz-isti-dan",
  },
  roses: {
    de: "rosen-liefern", en: "roses-delivery-vienna", tr: "viyana-gul-gonder", bks: "dostava-ruza-bec",
    uk: "dostavka-troiand-viden", ru: "dostavka-roz-vena", pl: "roze-z-dostawa-wieden", ro: "livrare-trandafiri-viena",
    hu: "rozsa-kuldes-becs", ar: "ward-ahmar-vienna", bg: "dostavka-na-rozi-viena", fa: "ersal-roz-dar-vien",
    sk: "dorucenie-ruzi-viden", it: "consegna-rose-vienna", fr: "livraison-roses-vienne", es: "enviar-rosas-viena",
    ce: "rozanash-dakhachor-venakh", sq: "trendafila-ne-vjene", sv: "skicka-rosor-wien", no: "send-roser-i-wien",
    da: "roser-levering-wien", fi: "ruusut-wien", nl: "rozen-bezorgen-wenen", cs: "doruceni-ruzi-viden",
    sl: "dostava-vrtnic-dunaj",
  },
  // No German topic page: German funeral searches go to the category /blumen/trauer.
  funeral: {
    en: "funeral-flowers-vienna", tr: "viyana-cenaze-cicegi", bks: "vijenci-za-sahranu-bec", uk: "kvity-na-pokhoron-viden",
    ru: "cvety-i-venki-na-pohorony", pl: "kwiaty-na-pogrzeb-wieden", ro: "flori-coroane-funerare-viena",
    hu: "temetesi-virag-koszoru-becs", ar: "ward-taziya-vienna", bg: "tsvetya-i-ventsi-za-pogrebenie",
    fa: "gol-va-taj-gol-tarhim-vien", sk: "smutocne-kvety-a-vence", it: "fiori-funebri-vienna", fr: "fleurs-deuil-vienne",
    es: "flores-funebres-viena", sq: "lule-mortore-vjene", sv: "begravningsblommor-wien", no: "begravelsesblomster-wien",
    da: "begravelsesblomster-wien", fi: "hautajaiskukat-wien", nl: "rouwbloemen-wenen", cs: "smutecni-kytice-a-vence-viden",
    sl: "zalni-venci-in-cvetje",
  },
  // 14 February everywhere (unlike Mother's Day, which differs by country).
  valentines: {
    de: "valentinstag-blumen-wien", en: "valentines-day-flowers-vienna", tr: "sevgililer-gunu-cicek",
    bks: "cvijece-za-valentinovo", uk: "kvity-na-den-valentyna", ru: "cvety-na-den-valentina", pl: "walentynki-kwiaty-wieden",
    ro: "flori-de-valentines-day", hu: "valentin-napi-virag-becs", ar: "ward-eid-alhub", bg: "tsvetya-za-sveti-valentin",
    fa: "gol-valentin-vien", sk: "kvety-na-valentina", it: "san-valentino-fiori-vienna", fr: "saint-valentin-vienne",
    es: "san-valentin-viena",
  },
  hospital: { de: "blumen-ins-krankenhaus-liefern-wien", en: "hospital-flower-delivery-vienna" },
  hotel: { de: "blumen-ins-hotel-liefern-wien", en: "flowers-for-hotel-guests-vienna" },
};

/** The group a topic page belongs to (by language and slug), or `null`. */
export function landingHreflangGroup(locale: Locale, slug: string): LandingHreflangGroup | null {
  for (const [id, slugs] of Object.entries(LANDING_HREFLANG_GROUPS) as [LandingHreflangGroup, Partial<Record<Locale, string>>][]) {
    if (slugs[locale] === slug) return id;
  }
  return null;
}

/**
 * hreflang map (code → public path, e.g. `{ de: "/blumenversand-wien", en: "/en/send-flowers-vienna", … }`)
 * for a topic page, or `undefined` when it has no equivalent in another language.
 *
 * `isListed(locale, slug)` says whether that page exists and is indexable (indexability gate):
 * only such pages are members, so every member lists the same set (reciprocal) and no link
 * points to a missing or noindex page. BKS appears as bs/hr/sr; `x-default` points to German
 * when a German page is a member (as on the rest of the site).
 */
export function landingLanguageAlternates(
  locale: Locale,
  slug: string,
  isListed: (locale: Locale, slug: string) => boolean,
  locales: readonly Locale[],
): Record<string, string> | undefined {
  const group = landingHreflangGroup(locale, slug);
  if (!group) return undefined;
  const slugs = LANDING_HREFLANG_GROUPS[group];
  const members = locales.filter((l) => slugs[l] && isListed(l, slugs[l]!));
  if (members.length < 2 || !members.includes(locale)) return undefined;
  const out: Record<string, string> = {};
  for (const l of members) for (const code of LOCALE_INFO[l].hreflang) out[code] = localizePath(l, `/${slugs[l]}`);
  if (members.includes(DEFAULT_LOCALE)) out["x-default"] = localizePath(DEFAULT_LOCALE, `/${slugs[DEFAULT_LOCALE]}`);
  return out;
}

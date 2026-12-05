import { routes } from "@/lib/urls";
import { DEFAULT_LOCALE, liveLocales } from "@/i18n/config";
import { localizePath } from "@/i18n/paths";

/** Private/utility areas that carry no content (German paths as in `routes`). */
const PRIVATE = [routes.checkout, routes.account, routes.cart] as const;

/**
 * Disallow list of robots.txt: admin, partner portal, API and the checkout/account/cart pages of
 * every live language (`/en/cart`, `/tr/sepet`, …; they are `noindex` anyway – this saves crawl
 * budget). Never a content page: tests/unit/robots.test.ts checks shop, product, delivery, FAQ,
 * topic pages and llms.txt for every crawler in AI_AND_SEARCH_CRAWLERS (src/lib/geo/robots-eval.ts).
 */
export function robotsDisallowList(): string[] {
  const localized = liveLocales().filter((l) => l !== DEFAULT_LOCALE).flatMap((l) => PRIVATE.map((p) => localizePath(l, p)));
  return [...new Set([routes.admin, "/partner", "/api", ...PRIVATE, ...localized])];
}

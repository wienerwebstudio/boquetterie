import type { Locale } from "@/i18n/config";

/**
 * Press page (/presse, /en/press): short description, verified facts and the press contact
 * for editors and AI assistants (docs/seo/OFFPAGE.md, OP-08). Content lives in
 * content/pages.json (slug "presse") and its English translation in content/i18n-en.json;
 * only facts from the repository and the owners – no "as seen in", no invented history.
 */
export const PRESS_SLUG = "presse";

/** Languages with a translation of the page. Others show the German text and stay out of the index. */
export const PRESS_LOCALES: readonly Locale[] = ["de", "en"];

export const isPressLocale = (locale: string) => (PRESS_LOCALES as readonly string[]).includes(locale);

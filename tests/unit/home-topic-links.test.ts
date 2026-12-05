import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { LandingPage } from "@/types";
import { LIVE_LOCALES } from "@/i18n/config";
import { homeTopicLinks } from "@/lib/internal-links";

const read = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", `${file}.json`), "utf8")) as LandingPage[];
const pagesOf = (l: string) => read(l === "de" ? "landing-pages" : `landing-pages-${l}`);
const TODAY = "2026-12-05";

/** More cases (seasonal slot, click depth) in internal-links.test.ts. */
describe("topic pages linked from the home page", () => {
  it("German: delivery hub, same day, weekend, roses, birthday – all existing pages", () => {
    const links = homeTopicLinks(pagesOf("de"), "de", "2026-08-15").map((p) => p.href);
    expect(links.slice(0, 5)).toEqual(["/blumenversand-wien", "/blumen-heute-liefern-wien", "/blumen-am-wochenende-liefern", "/rosen-liefern", "/blumen-zum-geburtstag"]);
  });

  it("every live language links 4–6 of its own topic pages, the delivery hub first", () => {
    for (const l of LIVE_LOCALES.filter((x) => x !== "de")) {
      const pages = pagesOf(l);
      const links = homeTopicLinks(pages, l, TODAY);
      expect(links.length, l).toBeGreaterThanOrEqual(4);
      expect(links.length, l).toBeLessThanOrEqual(6);
      expect(new Set(links.map((p) => p.href)).size, l).toBe(links.length);
      for (const p of links) expect(pages.some((x) => `/${x.slug}` === p.href), `${l}${p.href}`).toBe(true);
    }
    expect(homeTopicLinks(pagesOf("en"), "en", TODAY)[0].href).toBe("/send-flowers-vienna");
  });

  it("never links a page with a placeholder section", () => {
    const de = pagesOf("de");
    const hub = de.find((p) => p.slug === "blumenversand-wien")!;
    const unfinished = { ...hub, sections: [...hub.sections, { heading: "x", paragraphs: ["[…]"], placeholder: true }] };
    const links = homeTopicLinks([unfinished, ...de.filter((p) => p !== hub)], "de", TODAY).map((p) => p.href);
    expect(links).not.toContain("/blumenversand-wien");
  });
});

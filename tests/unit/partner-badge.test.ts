import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Off-Page OP-15: optional partner badge – brand anchor only, no keyword text, nofollow recommended. */
describe("partner badge", () => {
  const svg = readFileSync("public/images/brand/partner-badge.svg", "utf8");
  const doc = readFileSync("docs/PARTNER-PORTAL.md", "utf8");

  it("is an accessible SVG with the brand as its only name", () => {
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg).toContain('role="img"');
    expect(svg).toContain("<title id=\"t\">Partner-Floristik von Blumora</title>");
    expect(svg).not.toMatch(/blumenversand|lieferung|delivery|wien|vienna|<script|href=/i);
  });

  it("documents a brand-anchored snippet to the home page with rel=nofollow", () => {
    const snippet = /```html\n([\s\S]*?)```/.exec(doc.slice(doc.indexOf("Partner-Badge")))?.[1] ?? "";
    expect(snippet).toContain('href="https://blumora.at/"');
    expect(snippet).toContain('rel="nofollow"');
    expect(snippet).toContain('alt="Partner-Floristik von Blumora"');
  });
});

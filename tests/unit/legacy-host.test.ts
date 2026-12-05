import { describe, expect, it } from "vitest";
import { legacyHostRedirect } from "@/lib/legacy-host";
import { normalizeTrailingSlash } from "@/i18n/paths";

describe("old domain bloomery.at → blumora.at", () => {
  it("redirects in one hop to the canonical public URL, keeping path and query", () => {
    expect(legacyHostRedirect("bloomery.at", "/")).toBe("https://blumora.at/");
    expect(legacyHostRedirect("bloomery.at", "/blumen/rosen")).toBe("https://blumora.at/blumen/rosen");
    expect(legacyHostRedirect("www.bloomery.at", "/en/flowers", "?x=1")).toBe("https://blumora.at/en/flowers?x=1");
    expect(legacyHostRedirect("BLOOMERY.AT:443", "/produkt/x")).toBe("https://blumora.at/produkt/x");
  });

  it("resolves /de/…, German segments under another language and trailing slashes in the same hop", () => {
    expect(legacyHostRedirect("bloomery.at", "/de")).toBe("https://blumora.at/");
    expect(legacyHostRedirect("bloomery.at", "/de/blumen/rosen")).toBe("https://blumora.at/blumen/rosen");
    expect(legacyHostRedirect("www.bloomery.at", "/en/blumen")).toBe("https://blumora.at/en/flowers");
    expect(legacyHostRedirect("bloomery.at", "/blumen/")).toBe("https://blumora.at/blumen");
  });

  it("leaves the API and every other host alone", () => {
    expect(legacyHostRedirect("bloomery.at", "/api/webhooks/x")).toBeNull();
    expect(legacyHostRedirect("bloomery.at", "/api")).toBeNull();
    expect(legacyHostRedirect("blumora.at", "/blumen")).toBeNull();
    expect(legacyHostRedirect("notbloomery.at", "/")).toBeNull();
    expect(legacyHostRedirect(null, "/")).toBeNull();
  });
});

describe("trailing slash", () => {
  it("strips it from page paths only", () => {
    expect(normalizeTrailingSlash("/blumen/")).toBe("/blumen");
    expect(normalizeTrailingSlash("/en/flowers/rosen/")).toBe("/en/flowers/rosen");
    expect(normalizeTrailingSlash("/blumenversand-wien//")).toBe("/blumenversand-wien");
    expect(normalizeTrailingSlash("/")).toBeNull();
    expect(normalizeTrailingSlash("/blumen")).toBeNull();
    expect(normalizeTrailingSlash("/api/webhooks/x/")).toBeNull();
    expect(normalizeTrailingSlash("/admin/")).toBeNull();
  });
});

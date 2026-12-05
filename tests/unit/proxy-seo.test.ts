import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

/** URL hygiene in the proxy: one hop from the old domain, no trailing-slash duplicates. */
const run = (url: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(url, { headers: { host: new URL(url).host, ...headers } }));

describe("proxy redirects", () => {
  it("sends bloomery.at to the canonical blumora.at URL with one 301", async () => {
    const res = await run("https://bloomery.at/blumen/rosen?x=1");
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://blumora.at/blumen/rosen?x=1");
    const de = await run("https://www.bloomery.at/de/");
    expect(de.status).toBe(301);
    expect(de.headers.get("location")).toBe("https://blumora.at/");
  });

  it("keeps the API reachable on the old host", async () => {
    const res = await run("https://bloomery.at/api/webhooks/riderx");
    expect(res.headers.get("location")).toBeNull();
  });

  it("strips a trailing slash with one 308 (no loop back to the slash)", async () => {
    const res = await run("https://blumora.at/blumen/?farbe=rot");
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://blumora.at/blumen?farbe=rot");
    const en = await run("https://blumora.at/en/blumen/");
    expect(en.headers.get("location")).toBe("https://blumora.at/en/flowers");
    const clean = await run("https://blumora.at/blumen");
    expect(clean.headers.get("location")).toBeNull();
    expect(clean.headers.get("x-middleware-rewrite")).toContain("/de/blumen");
  });
});

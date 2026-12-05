import { describe, expect, it } from "vitest";
import { applyTaskStatus, baselineComparison, buildTasks, editorFor, taskId } from "@/lib/seo/tasks";
import type { Candidate } from "@/lib/seo/analysis";
import type { SeoActionType } from "@/lib/seo/types";

const cand = (query: string, page: string | null, action: SeoActionType | null, score: number): Candidate => ({
  query, intent: "transactional", page,
  current: { clicks: 1, impressions: 100, ctr: 0.01, position: 15 }, previous: null,
  target: "match", cannibalised: action === "cannibalisation", action, expected: 0.01,
  result: { score, ev: score / 10, unit: "eur", parts: { expectedCtr: 0.01, targetPos: 5, deltaClicks: 1, value: 1, w: 1, f: 0.75, tau: 1, lambda: 1, kappa: 1, effort: "M" } },
});

const candidates = [
  cand("flower delivery vienna austria", "/en", "content-links", 40),
  cand("flowers delivery vienna", "/en", "content-links", 20),
  cand("flower delivery vienna", "/en", "content-links", 10),
  cand("blumenabo wien", "/blumen-abo", "indexability", 30),
  cand("blumen wien", null, "content-links", 5),
  cand("rosen", "/blumen/rosen", null, 60), // observe only → no task
];

describe("SEO tasks", () => {
  it("bundles per (action, page): max + 10 % of the rest, stable ids", () => {
    const tasks = buildTasks({ candidates, protect: [], states: [] });
    expect(tasks).toHaveLength(3);
    const en = tasks.find((t) => t.page === "/en")!;
    expect(en.score).toBe(43); // 40 + 0.1 × (20 + 10)
    expect(en.queries).toHaveLength(3);
    expect(en.id).toBe(taskId("content-links", "/en"));
    expect(en.editorHref).toBe("/admin/startseite");
    expect(tasks.map((t) => t.id)).toEqual(buildTasks({ candidates: [...candidates].reverse(), protect: [], states: [] }).map((t) => t.id));
    expect(tasks[0].page).toBe("/en"); // sorted by score
    expect(tasks.find((t) => t.target === "query:blumen wien")?.title).toMatch(/rankende Seite unbekannt/);
    expect(tasks.find((t) => t.type === "indexability")?.caution).toMatch(/Inhaber-Entscheidung/);
  });

  it("keeps the stored status when recomputed; done stores a baseline", () => {
    const id = taskId("content-links", "/en");
    let states = applyTaskStatus([], { id, status: "doing", note: "Title testen" }, "2026-12-05T10:00:00Z");
    let t = buildTasks({ candidates, protect: [], states }).find((x) => x.id === id)!;
    expect(t.status).toBe("doing");
    expect(t.note).toBe("Title testen");
    states = applyTaskStatus(states, { id, status: "done", baseline: { date: "2026-12-05", clicks: 2, impressions: 300, position: 22, revenue: 0, days: 28 } }, "2026-12-05T11:00:00Z");
    expect(states).toHaveLength(1);
    expect(states[0].note).toBe("Title testen");
    expect(buildTasks({ candidates, protect: [], states }).some((x) => x.id === id)).toBe(false);
    t = buildTasks({ candidates, protect: [], states, includeClosed: true }).find((x) => x.id === id)!;
    expect(t.status).toBe("done");
    expect(baselineComparison(t.state, "2026-12-20", { clicks: 5, impressions: 400, position: 18, revenue: 0 })).toMatchObject({ ready: false, daysLeft: 13 });
    expect(baselineComparison(t.state, "2027-01-02", { clicks: 5, impressions: 400, position: 18, revenue: 0 })).toMatchObject({ ready: true, after: { clicks: 5 } });
  });

  it("a dismissed task only returns at +20 points", () => {
    const id = taskId("indexability", "/blumen-abo");
    const states = applyTaskStatus([], { id, status: "dismissed", score: 30 }, "2026-12-05T10:00:00Z");
    expect(buildTasks({ candidates, protect: [], states }).some((t) => t.id === id)).toBe(false);
    const higher = candidates.map((c) => (c.query === "blumenabo wien" ? cand(c.query, c.page, c.action, 49) : c));
    expect(buildTasks({ candidates: higher, protect: [], states }).some((t) => t.id === id)).toBe(false);
    const much = candidates.map((c) => (c.query === "blumenabo wien" ? cand(c.query, c.page, c.action, 50) : c));
    expect(buildTasks({ candidates: much, protect: [], states }).find((t) => t.id === id)?.status).toBe("open");
  });

  it("adds protect tasks and links the right editor", () => {
    const tasks = buildTasks({ candidates: [], protect: [{ page: "/blumen/trauer", clicks: 3, prevClicks: 9, revenue: 330, ev: 12, score: 38, unit: "eur" }], states: [] });
    expect(tasks[0]).toMatchObject({ type: "protect", effort: "S", score: 38, editorHref: "/admin/kategorien" });
    expect(editorFor("/en/send-flowers-vienna")).toBe("/admin/landingpages");
    expect(editorFor("/produkt/amour")).toBe("/admin/produkte");
    expect(editorFor("/anlaesse/trauer")).toBe("/admin/anlaesse");
  });
});

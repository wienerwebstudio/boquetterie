import { describe, expect, it } from "vitest";
import { decodeShard, encodeShard, monthsBetween, replaceDays, shardName, type DayRow } from "@/lib/seo/shards";

const row = (date: string, a: string, b: string, clicks: number, impressions: number, position: number): DayRow => ({ date, a, b, clicks, impressions, position });
const at = "2026-12-05T06:41:00.000Z";

describe("GSC month shards", () => {
  it("encodes with dictionaries and decodes back", () => {
    const rows = [row("2026-11-03", "blumen wien", "/", 1, 20, 12.5), row("2026-11-03", "blumen wien", "/blumen", 0, 5, 30), row("2026-11-04", "flower delivery vienna", "/en", 2, 40, 22)];
    const shard = encodeShard("qp", "2026-11", [...rows, row("2026-12-01", "x", "/x", 1, 1, 1)], at);
    expect(shard.keysA).toEqual(["blumen wien", "flower delivery vienna"]);
    expect(shard.keysB).toEqual(["/", "/blumen", "/en"]);
    expect(shard.rows).toHaveLength(3); // other month dropped
    expect(shard.rows[0]).toEqual([3, 0, 0, 1, 20, 250]);
    const back = decodeShard(shard);
    expect(back.map((r) => ({ ...r, position: Math.round(r.position * 10) / 10 }))).toEqual(rows);
    expect(shardName("cp", "2026-11")).toBe("seo-gsc-cp-2026-11");
  });

  it("re-syncing a day replaces it instead of doubling", () => {
    const first = encodeShard("qp", "2026-11", [row("2026-11-03", "a", "/", 1, 10, 5), row("2026-11-04", "b", "/", 1, 10, 5)], at);
    const again = replaceDays(first, "qp", "2026-11", ["2026-11-04"], [row("2026-11-04", "b", "/", 3, 30, 4)], at);
    const twice = replaceDays(again, "qp", "2026-11", ["2026-11-04"], [row("2026-11-04", "b", "/", 3, 30, 4)], at);
    expect(twice).toEqual(again);
    const days = decodeShard(twice);
    expect(days.filter((r) => r.date === "2026-11-04")).toEqual([row("2026-11-04", "b", "/", 3, 30, 4)]);
    expect(days.filter((r) => r.date === "2026-11-03")).toHaveLength(1);
    // A synced day without rows clears the old ones; unused keys disappear.
    const cleared = replaceDays(twice, "qp", "2026-11", ["2026-11-04"], [], at);
    expect(cleared.keysA).toEqual(["a"]);
  });

  it("lists the months of a range", () => {
    expect(monthsBetween("2026-11-20", "2027-01-03")).toEqual(["2026-11", "2026-12", "2027-01"]);
    expect(monthsBetween("2026-12-01", "2026-11-01")).toEqual([]);
    expect(decodeShard(null)).toEqual([]);
  });
});

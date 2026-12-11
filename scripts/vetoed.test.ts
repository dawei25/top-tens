import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TOPICS } from "./topics";
import { VETOED, vetoOf } from "./vetoed";

// Coordinator, Dec 11: theme-parks and us-peaks came back as new debut lists for the Dec 21 week, though the owner had
// dropped them in November (docs/OWNER_PICKS.md). A list he turned down is never built again, under any id.
describe("lists the owner turned down (scripts/vetoed.ts)", () => {
  it("are no topic in topics.ts, by id or title", () => {
    const found = TOPICS.flatMap((t) => {
      const v = vetoOf(t);
      return v ? [`${t.id} ("${t.title}"): ${v.id}, ${v.date}, ${v.reason}`] : [];
    });
    expect(found).toEqual([]);
  });

  it("are no built puzzle in public/puzzles/index.json", () => {
    const index: { id: string; title: string }[] = JSON.parse(
      readFileSync(join(import.meta.dirname, "..", "public", "puzzles", "index.json"), "utf8"),
    );
    expect(index.filter((p) => vetoOf(p)).map((p) => p.id)).toEqual([]);
  });

  it("are caught by the titles they were proposed under, not only by their old ids", () => {
    const titles = [
      "Most-followed Facebook pages",
      "Most-followed X accounts",
      "Most-followed Twitter accounts",
      "US states with the highest peaks",
      "Most visited theme parks",
      "Most visited amusement parks",
    ];
    for (const title of titles) expect(vetoOf({ id: "new-id", title }), title).toBeDefined();
    // Lists he kept stay clear of the patterns.
    for (const title of ["Countries with the highest peaks", "Most-followed Instagram accounts", "Most visited US national parks"]) {
      expect(vetoOf({ id: "new-id", title }), title).toBeUndefined();
    }
    expect(new Set(VETOED.map((v) => v.id)).size).toBe(VETOED.length);
  });
});

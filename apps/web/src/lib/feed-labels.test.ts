import type { FeedEntry } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { frequencyLabel, groupEntriesByDay, savedLabel, timeAgo } from "./feed-labels.js";

const now = new Date(2026, 10, 18, 15, 0);

function entry(id: string, publishedAt: Date, extra: Partial<FeedEntry> = {}): FeedEntry {
  return {
    id,
    feed: { id: "f1", title: "Blog", kind: "rss" },
    title: id,
    publishedAt: publishedAt.toISOString(),
    fetchedAt: publishedAt.toISOString(),
    outcome: "none",
    ...extra,
  };
}

describe("groupEntriesByDay", () => {
  it("splits newest-first entries into Today, Yesterday and Earlier", () => {
    const groups = groupEntriesByDay(
      [
        entry("a", new Date(2026, 10, 18, 9, 0)),
        entry("b", new Date(2026, 10, 17, 23, 0)),
        entry("c", new Date(2026, 10, 12, 8, 0)),
        entry("d", new Date(2026, 9, 1, 8, 0)),
      ],
      now,
    );

    expect(groups.map((g) => [g.label, g.entries.map((e) => e.id)])).toEqual([
      ["Today", ["a"]],
      ["Yesterday", ["b"]],
      ["Earlier", ["c", "d"]],
    ]);
  });
});

describe("timeAgo", () => {
  it.each([
    [new Date(2026, 10, 18, 14, 56), "4 min ago"],
    [new Date(2026, 10, 18, 12, 0), "3 h ago"],
    [new Date(2026, 10, 14, 12, 0), "4 days ago"],
  ])("labels %s", (date, expected) => {
    expect(timeAgo(date.toISOString(), now)).toBe(expected);
  });
});

describe("frequencyLabel", () => {
  it("says how often a feed posts and when it last did", () => {
    expect(frequencyLabel(3, new Date(2026, 10, 14, 15, 0).toISOString(), now)).toBe(
      "About 3 posts a month · last one 4 days ago",
    );
    expect(frequencyLabel(0)).toBe("Fewer than one post a month");
  });
});

describe("savedLabel", () => {
  it("names where a saved entry went", () => {
    const at = new Date(2026, 10, 18);
    const project = { id: "p", name: "Reading", color: "teal", icon: "dot" } as const;

    expect(savedLabel(entry("a", at))).toBeUndefined();
    expect(savedLabel(entry("a", at, { outcome: "saved", item: { id: "i", state: "live" } }))).toBe(
      "Saved to Inbox",
    );
    expect(
      savedLabel(entry("a", at, { outcome: "saved", item: { id: "i", state: "live", project } })),
    ).toBe("Saved to Reading");
  });
});

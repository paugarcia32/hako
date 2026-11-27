import type { ItemSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { groupItems } from "./group-items.js";

function item(id: string, key: string): ItemSummary {
  return {
    id,
    url: `https://a.com/${id}`,
    title: id,
    type: "link",
    status: "inbox",
    tags: [],
    suggestedTags: [],
    createdBy: "user",
    fetchStatus: "ok",
    untitled: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    group: { key, label: key.toUpperCase() },
  };
}

describe("groupItems", () => {
  it("makes one section per run of items with the totals from the first page", () => {
    const sections = groupItems(
      [item("1", "a"), item("2", "a"), item("3", "b")],
      [
        { key: "a", label: "A", count: 2 },
        { key: "b", label: "B", count: 5 },
      ],
    );
    expect(
      sections.map(({ key, label, count, items }) => [key, label, count, items.length]),
    ).toEqual([
      ["a", "A", 2, 2],
      ["b", "B", 5, 1],
    ]);
  });

  it("falls back to the loaded items when there are no totals", () => {
    expect(groupItems([item("1", "a"), item("2", "a")]).map((s) => s.count)).toEqual([2]);
  });
});

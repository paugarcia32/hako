import type { TagSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  filterTagsByText,
  mergeSummary,
  renameConflictText,
  selectedItemCount,
  showingLabel,
  tagFilterCounts,
} from "./tag-list-view.js";

function tag(name: string, itemCount: number, extra: Partial<TagSummary> = {}): TagSummary {
  return {
    id: name,
    name,
    createdBy: { kind: "user" },
    status: "confirmed",
    itemCount,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...extra,
  };
}

const agent: TagSummary["createdBy"] = { kind: "apiKey", id: "k", name: "bot" };

describe("selectedItemCount", () => {
  it("sums the item counts", () => {
    expect(selectedItemCount([tag("a", 6), tag("b", 3)])).toBe(9);
    expect(selectedItemCount([])).toBe(0);
  });
});

describe("tagFilterCounts", () => {
  it("counts all, unused and agent tags", () => {
    const tags = [
      tag("a", 0),
      tag("b", 2, { createdBy: agent }),
      tag("c", 0, { createdBy: agent }),
    ];
    expect(tagFilterCounts(tags)).toEqual({ all: 3, unused: 2, agents: 2 });
  });
});

describe("filterTagsByText", () => {
  it("matches names case-insensitively", () => {
    const tags = [tag("Docker", 1), tag("rust", 1)];
    expect(filterTagsByText(tags, " dock ").map((t) => t.name)).toEqual(["Docker"]);
    expect(filterTagsByText(tags, "")).toBe(tags);
  });
});

describe("showingLabel", () => {
  it("only shows when the list is cut", () => {
    expect(showingLabel(12, 148)).toBe("Showing 12 of 148");
    expect(showingLabel(148, 148)).toBeUndefined();
  });
});

describe("renameConflictText", () => {
  it("names the taken tag and the merge offer", () => {
    expect(renameConflictText(tag("Rust", 2), { name: "rust" })).toEqual({
      taken: "A tag named “rust” already exists.",
      offer: "Merge “Rust” into it instead? Its 2 items get “rust”.",
    });
  });

  it("uses singular forms", () => {
    expect(renameConflictText(tag("Rust", 1), { name: "rust" }).offer).toBe(
      "Merge “Rust” into it instead? Its 1 item gets “rust”.",
    );
  });
});

describe("mergeSummary", () => {
  const preview = { itemsGaining: 7, itemsAlreadyHaving: 2, smartViewsUpdated: [] };

  it("describes gains, deletions and the kept description", () => {
    const summary = mergeSummary(
      [tag("docker2", 6), tag("containers", 3)],
      tag("docker", 41, { description: "Containers" }),
      preview,
    );
    expect(summary.gaining + summary.gets).toBe("7 items get “docker”. 2 already had it.");
    expect(summary.deleted).toBe(
      "“docker2” and “containers” are deleted. “docker” keeps its description.",
    );
    expect(summary.smartViews).toBeUndefined();
  });

  it("handles one source, no description and smart views", () => {
    const summary = mergeSummary([tag("docker2", 1)], tag("docker", 1), {
      itemsGaining: 1,
      itemsAlreadyHaving: 0,
      smartViewsUpdated: [{ id: "s", name: "S" }],
    });
    expect(summary.gaining + summary.gets).toBe("1 item gets “docker”.");
    expect(summary.deleted).toBe("“docker2” is deleted.");
    expect(summary.smartViews).toBe("1 smart view will be updated.");
  });

  it("lists three sources with commas", () => {
    const summary = mergeSummary([tag("a", 1), tag("b", 1), tag("c", 1)], tag("t", 1), preview);
    expect(summary.deleted).toBe("“a”, “b” and “c” are deleted.");
  });
});

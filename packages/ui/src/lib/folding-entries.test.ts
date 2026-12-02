import { describe, expect, it } from "vitest";
import { emptyFoldList, foldingEntries, nextFoldList } from "./folding-entries.js";

const a = { id: "a" };
const b = { id: "b" };
const c = { id: "c" };
const d = { id: "d" };

describe("foldingEntries", () => {
  it("keeps a removed item after the one it followed while it folds", () => {
    const entries = foldingEntries([a, c, d], [{ item: b, after: "a", index: 1 }], new Set());
    expect(entries).toEqual([{ item: a }, { item: b, fold: "leaving" }, { item: c }, { item: d }]);
  });

  it("keeps a removed first item at the top", () => {
    const entries = foldingEntries([b, c], [{ item: a, after: undefined, index: 0 }], new Set());
    expect(entries.map((entry) => entry.item.id)).toEqual(["a", "b", "c"]);
  });

  it("falls back to the old index when the item it followed is gone too", () => {
    const entries = foldingEntries([a, d], [{ item: c, after: "b", index: 2 }], new Set());
    expect(entries.map((entry) => entry.item.id)).toEqual(["a", "d", "c"]);
  });

  it("marks an item that came back as entering and drops its leaving copy", () => {
    const entries = foldingEntries([a, b], [{ item: b, after: "a", index: 1 }], new Set(["b"]));
    expect(entries).toEqual([{ item: a }, { item: b, fold: "entering" }]);
  });

  it("remembers where a removed item was and marks it returning when it comes back", () => {
    const start = emptyFoldList([a, b, c], "a b c", "inbox");
    const archived = nextFoldList(start, [a, c], "a c", "inbox");
    expect([...archived.leaving.values()]).toEqual([{ item: b, after: "a", index: 1 }]);
    const undone = nextFoldList(archived, [a, b, c], "a b c", "inbox");
    expect(undone.leaving.size).toBe(0);
    expect([...undone.returning]).toEqual(["b"]);
  });

  it("starts over without folding when the list is for another filter", () => {
    const start = emptyFoldList([a, b], "a b", "inbox");
    const next = nextFoldList(start, [c], "c", "archive");
    expect(next.leaving.size).toBe(0);
  });
});

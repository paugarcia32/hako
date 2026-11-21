import { describe, expect, it } from "vitest";
import { filterChips, removeFilterAt } from "./search-filters.js";

describe("filterChips", () => {
  it("lists the filters of a query in order", () => {
    expect(filterChips("sqlite backup status:inbox,read tag:rust")).toEqual([
      { index: 0, label: "status:inbox,read" },
      { index: 1, label: "tag:rust" },
    ]);
  });

  it("is empty without filters", () => {
    expect(filterChips("just words")).toEqual([]);
  });
});

describe("removeFilterAt", () => {
  it("rewrites the query without that filter and keeps the text", () => {
    expect(removeFilterAt("sqlite status:inbox,read tag:rust", 0)).toBe("sqlite tag:rust");
  });
});

import { describe, expect, it } from "vitest";
import { StatusPageSearch } from "./status-page-search.js";

describe("StatusPageSearch", () => {
  it("accepts a valid layout and sort", () => {
    expect(StatusPageSearch.parse({ layout: "board", sort: "title" })).toEqual({
      layout: "board",
      sort: "title",
    });
  });

  it("leaves both unset when absent", () => {
    expect(StatusPageSearch.parse({})).toEqual({});
  });

  it("keeps the open item id and drops an empty one", () => {
    expect(StatusPageSearch.parse({ item: "abc" })).toEqual({ item: "abc" });
    expect(StatusPageSearch.parse({ item: "" })).toEqual({});
  });

  it("drops invalid values and relevance", () => {
    expect(StatusPageSearch.parse({ layout: "grid", sort: "relevance" })).toEqual({});
  });
});

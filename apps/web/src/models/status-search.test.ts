import { describe, expect, it } from "vitest";
import { StatusSearch } from "./status-search.js";

describe("StatusSearch", () => {
  it("accepts a valid status and layout", () => {
    expect(StatusSearch.parse({ status: "inbox", layout: "board" })).toEqual({
      status: "inbox",
      layout: "board",
    });
  });

  it("drops invalid values", () => {
    expect(StatusSearch.parse({ status: "nope", layout: "grid" })).toEqual({});
  });
});

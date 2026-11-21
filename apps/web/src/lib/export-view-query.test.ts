import { describe, expect, it } from "vitest";
import { exportViewQuery } from "./export-view-query.js";

describe("exportViewQuery", () => {
  it("uses the search text on the search page", () => {
    expect(exportViewQuery("/search", " is:read ", undefined)).toBe("is:read");
  });

  it("uses the query of the smart view on a view page", () => {
    expect(exportViewQuery("/views/v1", undefined, "tag:ai")).toBe("tag:ai");
  });

  it("has no view elsewhere or when the query is empty", () => {
    expect(exportViewQuery("/all", "x", "y")).toBeUndefined();
    expect(exportViewQuery("/search", "  ", undefined)).toBeUndefined();
    expect(exportViewQuery("/views/v1", undefined, undefined)).toBeUndefined();
  });
});

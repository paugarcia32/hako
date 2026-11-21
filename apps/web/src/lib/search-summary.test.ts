import { describe, expect, it } from "vitest";
import { searchSummary } from "./search-summary.js";

describe("searchSummary", () => {
  it("counts items and passages", () => {
    expect(searchSummary(5, 8, false, true)).toBe("5 items · 8 passages · matched by text");
  });

  it("marks more pages with a plus", () => {
    expect(searchSummary(20, 31, true, true)).toBe("20+ items · 31 passages · matched by text");
  });

  it("uses singular forms and names filters when there is no text", () => {
    expect(searchSummary(1, 1, false, false)).toBe("1 item · 1 passage · matched by filters");
  });
});

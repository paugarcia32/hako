import { describe, expect, it } from "vitest";
import { parseSidebarHidden } from "./sidebar-preference.js";

describe("parseSidebarHidden", () => {
  it("hides the sidebar only when it was stored hidden", () => {
    expect(parseSidebarHidden("hidden")).toBe(true);
    expect(parseSidebarHidden(null)).toBe(false);
    expect(parseSidebarHidden("something else")).toBe(false);
  });
});

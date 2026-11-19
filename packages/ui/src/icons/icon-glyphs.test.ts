import { describe, expect, it } from "vitest";
import { iconGlyphs } from "./icon-glyphs.js";

const designSystemNames = [
  "inbox",
  "layers",
  "archive",
  "search",
  "folder",
  "tag",
  "rss",
  "settings",
  "link",
  "article",
  "video",
  "pdf",
  "tweet",
  "plus",
  "check",
  "checkCircle",
  "x",
  "more",
  "refresh",
  "alert",
  "loader",
  "agent",
  "sparkle",
  "user",
  "list",
  "board",
  "external",
  "trash",
  "sort",
  "filter",
  "chevronDown",
  "chevronRight",
  "copy",
  "key",
  "upload",
  "book",
  "clock",
  "sun",
  "moon",
  "monitor",
  "activity",
  "note",
  "play",
  "warning",
  "undo",
];

describe("iconGlyphs", () => {
  it.each(designSystemNames)("maps %s to a Hugeicons glyph", (name) => {
    const glyph = Object.entries(iconGlyphs).find(([key]) => key === name)?.[1];
    expect(glyph).toBeDefined();
    expect(glyph?.length).toBeGreaterThan(0);
  });

  it("has no names outside the design system", () => {
    expect(Object.keys(iconGlyphs).sort()).toEqual([...designSystemNames].sort());
  });
});

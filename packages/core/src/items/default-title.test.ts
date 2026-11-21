import { describe, expect, it } from "vitest";
import { isUntitled } from "./default-title.js";

const url = "https://example.com/a?b=1";

describe("isUntitled", () => {
  it("is true while the title is still the one made from the URL", () => {
    expect(isUntitled({ url, title: "example.com/a?b=1", titleSource: "default" })).toBe(true);
  });

  it("is false once the item has a title of its own", () => {
    expect(isUntitled({ url, title: "A page", titleSource: "default" })).toBe(false);
    expect(isUntitled({ url, title: "A page", titleSource: "extracted" })).toBe(false);
    expect(isUntitled({ url, title: "example.com/a?b=1", titleSource: "user" })).toBe(false);
  });

  it("is false for a file", () => {
    expect(isUntitled({ title: "notes.pdf", titleSource: "default" })).toBe(false);
  });
});

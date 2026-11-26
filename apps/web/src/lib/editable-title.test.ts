import { describe, expect, it } from "vitest";
import { editableTitle } from "./editable-title.js";

describe("editableTitle", () => {
  it("keeps a real title", () => {
    expect(editableTitle({ title: "Notes on SQLite", untitled: false })).toBe("Notes on SQLite");
  });

  it("leaves the field empty for an item that only has a made-up title", () => {
    expect(editableTitle({ title: "example.org/a", untitled: true })).toBe("");
  });
});

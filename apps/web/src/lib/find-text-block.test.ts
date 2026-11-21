import { describe, expect, it } from "vitest";
import { findTextBlock } from "./find-text-block.js";

const blocks = [
  "Intro to the schema",
  "SQLite keeps everything in one file, which makes backups a copy.",
  "Another paragraph about search and ranking.",
];

describe("findTextBlock", () => {
  it("finds the block that contains the passage", () => {
    expect(findTextBlock(blocks, "everything in one file")).toBe(1);
  });

  it("ignores case and whitespace differences", () => {
    expect(findTextBlock(blocks, "  ANOTHER\n paragraph   about ")).toBe(2);
  });

  it("matches a passage that is only part of a longer block", () => {
    expect(findTextBlock(blocks, "SQLite keeps everything in one file")).toBe(1);
  });

  it("matches on the first 60 characters only", () => {
    const long = `SQLite keeps everything in one file, which makes backups a copy. ${"x".repeat(100)}`;
    expect(findTextBlock(blocks, long)).toBe(1);
  });

  it("matches a passage that spans two blocks on the earlier one", () => {
    expect(findTextBlock(blocks, "which makes backups a copy. Another paragraph about")).toBe(1);
  });

  it("ignores ellipses added around a snippet", () => {
    expect(findTextBlock(blocks, "…one file, which makes…")).toBe(1);
  });

  it("reads a markdown passage the way it renders", () => {
    const rendered = ["Your selected configuration includes:", "Two assembled keyboard halves"];
    const passage =
      "…Your selected configuration includes:\n\n- Two **assembled** keyboard halves\n- Batteries";
    expect(findTextBlock(rendered, passage)).toBe(0);
    expect(
      findTextBlock(
        ["Intro", "Read the docs and run it"],
        "Read [the docs](https://x.example) and `run` it",
      ),
    ).toBe(1);
  });

  it.each([
    ["no match", "something else entirely"],
    ["an empty passage", "   "],
  ])("returns undefined for %s", (_, passage) => {
    expect(findTextBlock(blocks, passage)).toBeUndefined();
  });
});

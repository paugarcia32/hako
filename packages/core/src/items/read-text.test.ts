import { describe, expect, it } from "vitest";
import { ValidationError } from "../errors.js";
import type { TextWindow } from "./models/text-window.js";
import { readText } from "./read-text.js";
import { maxReadingLength, readWindow } from "./read-window.js";

const long = "Quokkas cross the river. ".repeat(1000);

function readAll(text: string): string[] {
  const windows: string[] = [];
  let offset: number | undefined = 0;
  while (offset !== undefined) {
    const window: TextWindow = readWindow(text, offset);
    windows.push(window.text);
    offset = window.nextOffset;
  }
  return windows;
}

describe("readWindow", () => {
  it.each([
    ["paragraphs", "A paragraph of text.\n\n".repeat(3000)],
    ["one long line", long.repeat(3)],
    ["no spaces", "x".repeat(maxReadingLength * 2 + 5)],
    ["emoji", `x${"🦘".repeat(maxReadingLength)}`],
  ])("reads %s in windows that lose and repeat nothing", (_, text) => {
    const windows = readAll(text);

    expect(windows.length).toBeGreaterThan(1);
    expect(windows.join("")).toBe(text);
    for (const window of windows) {
      expect(window.length).toBeLessThanOrEqual(maxReadingLength);
      expect(window.isWellFormed()).toBe(true);
    }
  });

  it("rejects an offset past the end", () => {
    expect(() => readWindow("short", 5)).toThrow(ValidationError);
  });
});

describe("readText", () => {
  const sections = [
    { title: "One", level: 1, text: `# One\n\n${long}` },
    { title: "Two", level: 2, text: "## Two\n\nShort" },
  ];

  it("returns a short text whole", () => {
    expect(readText([{ text: "Intro" }, { title: "A", text: "# A" }], "section", {})).toEqual({
      kind: "text",
      count: 2,
      length: 10,
      from: 1,
      to: 2,
      text: "Intro\n\n# A",
    });
  });

  it("returns the outline of a long text, and a section when asked", () => {
    expect(readText(sections, "section", {})).toMatchObject({
      kind: "outline",
      count: 2,
      entries: [
        { number: 1, title: "One" },
        { number: 2, title: "Two", level: 2, length: 13 },
      ],
    });
    expect(readText(sections, "section", { from: 2 })).toMatchObject({
      kind: "text",
      from: 2,
      to: 2,
      text: "## Two\n\nShort",
    });
  });

  it("starts reading a long text that has no headings", () => {
    expect(readText([{ text: long }], "section", {})).toMatchObject({
      kind: "text",
      nextOffset: expect.any(Number),
    });
  });

  it("names the pages and says which have no text", () => {
    const pages = [{ text: "First" }, { text: "" }, { text: "Third" }];

    expect(readText(pages, "page", { from: 1, to: 9 })).toMatchObject({
      to: 3,
      text: "[Page 1]\nFirst\n\n[Page 2: no text found]\n\n[Page 3]\nThird",
    });
  });

  it("is empty when no part has text", () => {
    expect(readText([], "section", {})).toEqual({ kind: "empty" });
    expect(readText([{ text: "" }], "page", { from: 1 })).toEqual({ kind: "empty" });
  });

  it.each([{ from: 3 }, { from: 2, to: 1 }, { from: 0 }])("rejects the range %o", (range) => {
    expect(() => readText(sections, "section", range)).toThrow(ValidationError);
  });
});

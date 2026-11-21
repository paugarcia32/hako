import { describe, expect, it } from "vitest";
import { activeParagraphIndex, groupTranscript } from "./group-transcript.js";

const line = (start: number, text: string) => ({ start, text });

describe("groupTranscript", () => {
  it("joins short segments into one paragraph", () => {
    const blocks = groupTranscript([line(0, "Hello"), line(5, "there"), line(9, "world")], []);
    expect(blocks).toEqual([{ kind: "paragraph", start: 0, text: "Hello there world" }]);
  });

  it("breaks at a sentence end once the paragraph is long enough", () => {
    const blocks = groupTranscript(
      [line(0, "One."), line(10, "Two."), line(18, "Three."), line(30, "Four")],
      [],
    );
    expect(blocks).toEqual([
      { kind: "paragraph", start: 0, text: "One. Two. Three." },
      { kind: "paragraph", start: 30, text: "Four" },
    ]);
  });

  it("does not break at a sentence end too early", () => {
    const blocks = groupTranscript([line(0, "One."), line(5, "Two"), line(8, "three")], []);
    expect(blocks).toHaveLength(1);
  });

  it("breaks after 45 seconds even without a sentence end", () => {
    const blocks = groupTranscript([line(0, "a"), line(20, "b"), line(44, "c"), line(50, "d")], []);
    expect(blocks.map((b) => b.start)).toEqual([0, 50]);
  });

  it("starts a new paragraph at each chapter, after its heading", () => {
    const blocks = groupTranscript(
      [line(0, "Intro"), line(10, "more"), line(30, "Schema talk"), line(40, "end")],
      [
        { start: 0, title: "Start" },
        { start: 30, title: "Schema" },
      ],
    );
    expect(blocks).toEqual([
      { kind: "chapter", start: 0, title: "Start" },
      { kind: "paragraph", start: 0, text: "Intro more" },
      { kind: "chapter", start: 30, title: "Schema" },
      { kind: "paragraph", start: 30, text: "Schema talk end" },
    ]);
  });

  it("collapses whitespace and drops empty segments", () => {
    const blocks = groupTranscript([line(0, " a \n b "), line(2, "  ")], []);
    expect(blocks).toEqual([{ kind: "paragraph", start: 0, text: "a b" }]);
  });

  it("returns nothing for an empty transcript", () => {
    expect(groupTranscript([], [])).toEqual([]);
  });
});

describe("activeParagraphIndex", () => {
  const blocks = groupTranscript(
    [line(0, "One."), line(30, "Two.")],
    [{ start: 30, title: "Part" }],
  );

  it("picks the last paragraph that has started", () => {
    expect(activeParagraphIndex(blocks, 12)).toBe(0);
    expect(activeParagraphIndex(blocks, 31)).toBe(2);
  });

  it("is undefined before playback and before the first paragraph", () => {
    expect(activeParagraphIndex(blocks, undefined)).toBeUndefined();
    expect(activeParagraphIndex(groupTranscript([line(5, "x")], []), 2)).toBeUndefined();
  });
});

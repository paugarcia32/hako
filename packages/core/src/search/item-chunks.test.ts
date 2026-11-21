import { describe, expect, it } from "vitest";
import { itemChunks } from "./item-chunks.js";

const sentence = (n: number) => `Segment ${n} talks about gardening and soil for a while.`;

describe("itemChunks", () => {
  it("gives transcript chunks the start of the segment they begin in, and page chunks none", () => {
    const segments = Array.from({ length: 60 }, (_, i) => ({ start: i * 10, text: sentence(i) }));

    const chunks = itemChunks("Page text.", { segments, chapters: [] });

    const [page, ...transcript] = chunks;
    expect(page?.startSeconds).toBeUndefined();
    expect(transcript.length).toBeGreaterThan(1);
    expect(transcript[0]?.startSeconds).toBe(0);
    for (const chunk of transcript) {
      const first = segments.find((s) => chunk.text.startsWith(s.text.slice(0, 20)));
      expect(chunk.startSeconds).toBe(first?.start);
    }
  });

  it("starts a chapter's chunk at the chapter's first segment", () => {
    const segments = [
      { start: 0, text: "Intro words." },
      { start: 90, text: "Chapter body words." },
    ];
    const chapters = [
      { start: 0, title: "One" },
      { start: 90, title: "Two" },
    ];

    const chunks = itemChunks(undefined, { segments, chapters });

    expect(chunks.map((c) => [c.headingPath, c.startSeconds])).toEqual([
      ["One", 0],
      ["Two", 90],
    ]);
  });
});

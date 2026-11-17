import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chunkMarkdown, maxChunkLength, minChunkLength } from "./chunk-markdown.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

const sentence = (n: number) => `Sentence number ${n} talks about write ahead logging.`;
const paragraph = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => sentence(from + i)).join(" ");

describe("chunkMarkdown", () => {
  it("splits by headings and keeps each chunk's heading path", () => {
    expect(chunkMarkdown(fixture("guide.md"))).toEqual([
      {
        text: "Intro paragraph before any heading, with a link and bold text.",
        headingPath: [],
      },
      {
        text: "Run the installer and follow the prompts.\n\nnpm install hako\n\n# not a heading inside code",
        headingPath: ["Setup", "Install"],
      },
      { text: "Edit the config.toml file.", headingPath: ["Setup", "Configure"] },
      { text: "Plain usage notes.", headingPath: ["Usage"] },
    ]);
  });

  it("returns no chunks for empty or heading-only content", () => {
    expect(chunkMarkdown("")).toEqual([]);
    expect(chunkMarkdown("# Title\n\n## Sub\n")).toEqual([]);
  });

  it("groups short paragraphs into chunks of the target size without cutting them", () => {
    const paragraphs = Array.from({ length: 30 }, (_, i) => paragraph(i * 3, 3));
    const chunks = chunkMarkdown(paragraphs.join("\n\n"));

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks.slice(0, -1)) {
      expect(chunk.text.length).toBeGreaterThanOrEqual(minChunkLength);
      expect(chunk.text.length).toBeLessThanOrEqual(maxChunkLength);
    }
    expect(chunks.flatMap((c) => c.text.split("\n\n"))).toEqual(paragraphs);
  });

  it("splits a paragraph longer than the maximum at sentence boundaries", () => {
    const long = paragraph(0, 60);
    const chunks = chunkMarkdown(long);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(maxChunkLength);
      expect(chunk.text).toMatch(/^Sentence number \d+ .*logging\.$/);
    }
    expect(chunks.map((c) => c.text).join(" ")).toBe(long);
  });

  it("keeps a long code block whole", () => {
    const code = Array.from({ length: 80 }, (_, i) => `const value${i} = ${i};`).join("\n");
    const chunks = chunkMarkdown(`Before.\n\n\`\`\`ts\n${code}\n\`\`\`\n\nAfter.`);

    expect(chunks.map((c) => c.text)).toEqual(["Before.", code, "After."]);
  });

  it("pops deeper headings when a shallower one starts", () => {
    const md = "# A\n\n## B\n\n### C\n\nin c\n\n## D\n\nin d\n\n# E\n\nin e";
    expect(chunkMarkdown(md).map((c) => c.headingPath)).toEqual([
      ["A", "B", "C"],
      ["A", "D"],
      ["E"],
    ]);
  });
});

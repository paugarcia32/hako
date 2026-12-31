import type { MarkdownBlock } from "../models/markdown-block.js";

export const headingPattern = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
export const fencePattern = /^\s{0,3}(`{3,}|~{3,})/;

export function splitBlocks(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];

  function flushParagraph() {
    const text = paragraph.join("\n").trim();
    if (text) blocks.push({ kind: "paragraph", text });
    paragraph = [];
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const fence = line.match(fencePattern)?.[1];
    if (fence) {
      flushParagraph();
      const code: string[] = [];
      for (i++; i < lines.length; i++) {
        const next = lines[i] ?? "";
        if (next.trimStart().startsWith(fence)) break;
        code.push(next);
      }
      const text = code.join("\n").trimEnd();
      if (text.trim()) blocks.push({ kind: "code", text });
      continue;
    }

    const heading = line.match(headingPattern);
    if (heading?.[1]) {
      flushParagraph();
      blocks.push({
        kind: "heading",
        level: heading[1].length,
        text: toPlainText(heading[2] ?? ""),
      });
      continue;
    }

    if (line.trim() === "") flushParagraph();
    else paragraph.push(line);
  }
  flushParagraph();

  return blocks.map((block) =>
    block.kind === "paragraph" ? { ...block, text: toPlainText(block.text) } : block,
  );
}

export function toPlainText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

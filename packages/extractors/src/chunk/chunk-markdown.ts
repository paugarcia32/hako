import type { MarkdownChunk } from "../models/markdown-chunk.js";
import { splitBlocks } from "./split-blocks.js";
import { splitLongText } from "./split-long-text.js";

// Bump when the chunking output changes: items indexed with an older version are re-indexed.
export const chunkerVersion = 1;

export const minChunkLength = 800;
export const maxChunkLength = 1200;

export function chunkMarkdown(markdown: string): MarkdownChunk[] {
  const chunks: MarkdownChunk[] = [];
  const headings: { level: number; text: string }[] = [];
  let parts: string[] = [];
  let length = 0;

  function flush() {
    if (parts.length > 0) {
      chunks.push({ text: parts.join("\n\n"), headingPath: headings.map((h) => h.text) });
    }
    parts = [];
    length = 0;
  }

  function add(text: string) {
    if (parts.length > 0 && length + 2 + text.length > maxChunkLength) flush();
    parts.push(text);
    length += (parts.length > 1 ? 2 : 0) + text.length;
    if (length >= minChunkLength) flush();
  }

  for (const block of splitBlocks(markdown)) {
    if (block.kind === "heading") {
      flush();
      while ((headings.at(-1)?.level ?? 0) >= block.level) headings.pop();
      if (block.text) headings.push({ level: block.level, text: block.text });
    } else if (block.kind === "code" || block.text.length <= maxChunkLength) {
      add(block.text);
    } else {
      for (const piece of splitLongText(block.text, maxChunkLength)) add(piece);
    }
  }
  flush();

  return chunks;
}

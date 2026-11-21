import type { ItemTranscriptRecord } from "@hako/db";

// Segments read as paragraphs, one per chapter, with the chapter title as a heading so chunks
// keep the chapter as their heading path.
export function transcriptToMarkdown({
  segments,
  chapters,
}: Pick<ItemTranscriptRecord, "segments" | "chapters">): string {
  const ordered = [...chapters].sort((a, b) => a.start - b.start);
  const blocks: string[] = [];
  let words: string[] = [];
  let next = 0;

  function flush() {
    if (words.length > 0) blocks.push(words.join(" "));
    words = [];
  }

  for (const segment of segments) {
    while (next < ordered.length && (ordered[next]?.start ?? 0) <= segment.start) {
      flush();
      const title = ordered[next]?.title.trim();
      if (title) blocks.push(`## ${title}`);
      next += 1;
    }
    const text = segment.text.replace(/\s+/g, " ").trim();
    if (text) words.push(text);
  }
  flush();
  return blocks.join("\n\n");
}

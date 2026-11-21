import type { ItemTranscriptRecord } from "@hako/db";
import type { TranscriptMarkdown } from "./models/transcript-markdown.js";

// Segments read as paragraphs, one per chapter, with the chapter title as a heading so chunks
// keep the chapter as their heading path.
export function transcriptToMarkdown({
  segments,
  chapters,
}: Pick<ItemTranscriptRecord, "segments" | "chapters">): TranscriptMarkdown {
  const ordered = [...chapters].sort((a, b) => a.start - b.start);
  const blocks: string[] = [];
  const segmentStarts: TranscriptMarkdown["segmentStarts"] = [];
  let words: { text: string; start: number }[] = [];
  let next = 0;
  let length = 0;

  function flush() {
    if (words.length > 0) {
      let offset = length;
      for (const word of words) {
        segmentStarts.push({ offset, start: word.start });
        offset += word.text.length + 1;
      }
      blocks.push(words.map((word) => word.text).join(" "));
      length += blocks.at(-1)?.length ?? 0;
      length += 2;
    }
    words = [];
  }

  for (const segment of segments) {
    while (next < ordered.length && (ordered[next]?.start ?? 0) <= segment.start) {
      flush();
      const title = ordered[next]?.title.trim();
      if (title) {
        blocks.push(`## ${title}`);
        length += title.length + 3 + 2;
      }
      next += 1;
    }
    const text = segment.text.replace(/\s+/g, " ").trim();
    if (text) words.push({ text, start: segment.start });
  }
  flush();
  return { markdown: blocks.join("\n\n"), segmentStarts };
}

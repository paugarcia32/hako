import type { ItemTranscriptRecord, NewChunk } from "@hako/db";
import { toNewChunks } from "./to-new-chunks.js";
import { transcriptToMarkdown } from "./transcript-markdown.js";

const locateLength = 40;

// Each chunk carries the start of the transcript segment its text begins in.
function transcriptChunks(transcript: Pick<ItemTranscriptRecord, "segments" | "chapters">) {
  const { markdown, segmentStarts } = transcriptToMarkdown(transcript);
  let cursor = 0;
  let start = segmentStarts[0]?.start ?? 0;
  return toNewChunks(markdown).map((chunk): NewChunk => {
    const found = markdown.indexOf(chunk.text.slice(0, locateLength), cursor);
    if (found >= 0) {
      cursor = found;
      for (const segment of segmentStarts) {
        if (segment.offset > found) break;
        start = segment.start;
      }
    }
    return { ...chunk, startSeconds: start };
  });
}

// What search finds of an item: its page text first, then its transcript.
export function itemChunks(
  contentMd: string | undefined,
  transcript: Pick<ItemTranscriptRecord, "segments" | "chapters"> | undefined,
): NewChunk[] {
  return [
    ...(contentMd ? toNewChunks(contentMd) : []),
    ...(transcript ? transcriptChunks(transcript) : []),
  ];
}

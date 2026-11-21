import type { ItemTranscriptRecord, NewChunk } from "@hako/db";
import { toNewChunks } from "./to-new-chunks.js";
import { transcriptToMarkdown } from "./transcript-markdown.js";

// What search finds of an item: its page text first, then its transcript.
export function itemChunks(
  contentMd: string | undefined,
  transcript: Pick<ItemTranscriptRecord, "segments" | "chapters"> | undefined,
): NewChunk[] {
  return [
    ...(contentMd ? toNewChunks(contentMd) : []),
    ...(transcript ? toNewChunks(transcriptToMarkdown(transcript)) : []),
  ];
}

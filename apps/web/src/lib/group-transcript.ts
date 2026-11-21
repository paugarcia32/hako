import type { TranscriptBlock } from "../models/transcript-block.js";
import type { TranscriptChapter } from "../models/transcript-chapter.js";
import type { TranscriptSegment } from "../models/transcript-segment.js";

const maxParagraphSeconds = 45;
const minSentenceBreakSeconds = 20;
const sentenceEnd = /[.!?]["')\]]?$/;

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

// Chapters and paragraphs in reading order. A paragraph never crosses a chapter start; it ends at
// a sentence end once it is long enough, or when it reaches the maximum length.
export function groupTranscript(
  segments: TranscriptSegment[],
  chapters: TranscriptChapter[],
): TranscriptBlock[] {
  const sortedChapters = [...chapters].sort((a, b) => a.start - b.start);
  const blocks: TranscriptBlock[] = [];
  let nextChapter = 0;
  let start = 0;
  let text = "";

  function flush() {
    const body = clean(text);
    if (body) blocks.push({ kind: "paragraph", start, text: body });
    text = "";
  }

  segments.forEach((segment, index) => {
    let chapter = sortedChapters[nextChapter];
    while (chapter && chapter.start <= segment.start) {
      flush();
      blocks.push({ kind: "chapter", start: chapter.start, title: chapter.title });
      nextChapter += 1;
      chapter = sortedChapters[nextChapter];
    }
    if (!text) start = segment.start;
    text = `${text} ${segment.text}`;
    const following = segments[index + 1];
    if (!following) return;
    const length = following.start - start;
    const endsSentence = sentenceEnd.test(clean(text));
    const nextStartsChapter = chapter !== undefined && chapter.start <= following.start;
    if (
      nextStartsChapter ||
      length >= maxParagraphSeconds ||
      (endsSentence && length >= minSentenceBreakSeconds)
    ) {
      flush();
    }
  });
  flush();
  return blocks;
}

// The paragraph being spoken at `seconds`: the last one that has started.
export function activeParagraphIndex(
  blocks: TranscriptBlock[],
  seconds: number | undefined,
): number | undefined {
  if (seconds === undefined) return undefined;
  let found: number | undefined;
  blocks.forEach((block, index) => {
    if (block.kind === "paragraph" && block.start <= seconds) found = index;
  });
  return found;
}

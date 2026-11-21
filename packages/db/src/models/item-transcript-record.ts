import type { TranscriptChapter } from "./transcript-chapter.js";
import type { TranscriptSegment } from "./transcript-segment.js";

export type ItemTranscriptRecord = {
  itemId: string;
  language: string;
  auto: boolean;
  segments: TranscriptSegment[];
  chapters: TranscriptChapter[];
  createdAt: Date;
  updatedAt: Date;
};

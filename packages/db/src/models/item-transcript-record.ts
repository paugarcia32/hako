import type { TranscriptChapter } from "./transcript-chapter.js";
import type { TranscriptSegment } from "./transcript-segment.js";

export type ItemTranscriptRecord = {
  itemId: string;
  language: string;
  auto: boolean;
  segments: TranscriptSegment[];
  chapters: TranscriptChapter[];
  // The `chunkerVersion` its chunks were made with; unset until it was chunked with a start time.
  indexVersion?: number;
  createdAt: Date;
  updatedAt: Date;
};

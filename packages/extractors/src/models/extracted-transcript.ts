export type TranscriptSegment = {
  start: number;
  text: string;
};

export type TranscriptChapter = {
  start: number;
  title: string;
};

export type ExtractedTranscript = {
  language: string;
  auto: boolean;
  segments: TranscriptSegment[];
  chapters: TranscriptChapter[];
};

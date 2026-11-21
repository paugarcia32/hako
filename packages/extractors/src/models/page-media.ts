import type { ExtractedTranscript } from "./extracted-transcript.js";
import type { MediaKind } from "./media-kind.js";

export type PageMedia = {
  kind?: MediaKind;
  durationSeconds?: number;
  author?: string;
  publishedAt?: string;
  transcript?: ExtractedTranscript;
};

import type { ExtractedTranscript } from "./extracted-transcript.js";
import type { MediaKind } from "./media-kind.js";

export type ExtractedArticle = {
  title?: string;
  description?: string;
  siteName?: string;
  faviconUrl?: string;
  imageUrl?: string;
  lang?: string;
  contentMd: string;
  wordCount: number;
  kind?: MediaKind;
  durationSeconds?: number;
  author?: string;
  publishedAt?: string;
  transcript?: ExtractedTranscript;
};

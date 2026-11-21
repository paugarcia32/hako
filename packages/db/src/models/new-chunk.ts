export type NewChunk = {
  text: string;
  headingPath?: string;
  // PDF pages are 1-based.
  page?: number;
  // The start in seconds of the transcript text the chunk begins with; only transcript chunks have it.
  startSeconds?: number;
};

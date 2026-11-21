export type NewChunk = {
  text: string;
  headingPath?: string;
  // PDF pages are 1-based.
  page?: number;
};

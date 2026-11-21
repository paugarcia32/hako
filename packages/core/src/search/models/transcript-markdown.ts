export type TranscriptMarkdown = {
  markdown: string;
  // Where each segment's text begins in `markdown`, in order.
  segmentStarts: { offset: number; start: number }[];
};

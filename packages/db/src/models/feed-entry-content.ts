import type { FeedEntryRow } from "./feed-entry-row.js";

export type FeedEntryContent = Pick<
  FeedEntryRow,
  "url" | "urlNormalized" | "title" | "author" | "summaryMd" | "imageUrl"
>;

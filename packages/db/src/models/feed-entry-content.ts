import type { FeedEntryRow } from "./feed-entry-row.js";

// What a refresh may change on an entry it already has: never its read state or outcome.
export type FeedEntryContent = Pick<
  FeedEntryRow,
  "url" | "urlNormalized" | "title" | "author" | "summaryMd" | "imageUrl"
>;

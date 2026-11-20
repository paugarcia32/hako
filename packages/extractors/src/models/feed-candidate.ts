import type { ParsedFeed } from "./parsed-feed.js";

export type FeedCandidate = {
  url: string;
  feed: ParsedFeed;
  entryCountPerMonth: number;
  lastEntryAt?: Date;
  etag?: string;
  lastModified?: string;
};

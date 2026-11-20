import type { FeedEntryOutcome } from "./feed-entry-outcome.js";

export type FeedEntryRow = {
  id: string;
  feedId: string;
  guid: string;
  url?: string;
  urlNormalized?: string;
  title: string;
  author?: string;
  summaryMd?: string;
  imageUrl?: string;
  publishedAt: Date;
  fetchedAt: Date;
  readAt?: Date;
  outcome: FeedEntryOutcome;
  outcomeAt?: Date;
  itemId?: string;
  lastSeenAt: Date;
};

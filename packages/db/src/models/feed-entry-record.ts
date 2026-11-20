import type { FeedEntryFeed } from "./feed-entry-feed.js";
import type { FeedEntryItem } from "./feed-entry-item.js";
import type { FeedEntryRow } from "./feed-entry-row.js";

export type FeedEntryRecord = FeedEntryRow & {
  feed: FeedEntryFeed;
  item?: FeedEntryItem;
};

import type { FeedEntryCursor } from "./feed-entry-cursor.js";
import type { FeedEntryView } from "./feed-entry-view.js";

export type FeedEntryListQuery = {
  feedId?: string;
  view: FeedEntryView;
  after?: FeedEntryCursor;
  limit: number;
};

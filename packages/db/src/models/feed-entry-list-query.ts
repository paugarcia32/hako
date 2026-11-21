import type { FeedEntryView } from "./feed-entry-view.js";
import type { TimeIdCursor } from "./time-id-cursor.js";

export type FeedEntryListQuery = {
  feedId?: string;
  view: FeedEntryView;
  after?: TimeIdCursor;
  limit: number;
};

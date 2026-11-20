import type { FeedEntryView } from "@hako/db";

export type FeedEntryListFilter = {
  feedId?: string;
  view: FeedEntryView;
  cursor?: string;
  limit?: number;
};

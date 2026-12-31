import { z } from "zod";
import { FeedEntryListQuery } from "../feeds/feed-entry-list-query.js";

export const maxToolFeedEntries = 50;

export const ListFeedEntriesToolInput = z.object({
  feedId: FeedEntryListQuery.shape.feedId.describe("Only the entries of this feed"),
  view: FeedEntryListQuery.shape.view,
  limit: z.number().int().min(1).max(maxToolFeedEntries).default(20),
  cursor: FeedEntryListQuery.shape.cursor.describe("The cursor given by the previous page"),
});
export type ListFeedEntriesToolInput = z.infer<typeof ListFeedEntriesToolInput>;

import { z } from "zod";
import { FeedEntryView } from "./feed-entry-view.js";

export const maxFeedEntryPageSize = 100;

export const FeedEntryListQuery = z.object({
  feedId: z.string().min(1).optional(),
  view: FeedEntryView.default("unread"),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(maxFeedEntryPageSize).optional(),
});
export type FeedEntryListQuery = z.infer<typeof FeedEntryListQuery>;

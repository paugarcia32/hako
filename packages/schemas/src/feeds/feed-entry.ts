import { z } from "zod";
import { FeedEntryOutcome } from "./feed-entry-outcome.js";
import { FeedRef } from "./feed-ref.js";
import { SavedEntryItem } from "./saved-entry-item.js";

export const FeedEntry = z.object({
  id: z.string(),
  feed: FeedRef,
  url: z.string().optional(),
  title: z.string(),
  author: z.string().optional(),
  summary: z.string().optional(),
  imageUrl: z.string().optional(),
  publishedAt: z.iso.datetime(),
  fetchedAt: z.iso.datetime(),
  readAt: z.iso.datetime().optional(),
  outcome: FeedEntryOutcome,
  item: SavedEntryItem.optional(),
});
export type FeedEntry = z.infer<typeof FeedEntry>;

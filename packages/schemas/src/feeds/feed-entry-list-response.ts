import { z } from "zod";
import { FeedEntry } from "./feed-entry.js";

export const FeedEntryListResponse = z.object({
  entries: z.array(FeedEntry),
  nextCursor: z.string().optional(),
});
export type FeedEntryListResponse = z.infer<typeof FeedEntryListResponse>;

import { z } from "zod";
import { Feed } from "./feed.js";

export const FeedListResponse = z.object({
  feeds: z.array(Feed),
  unreadCount: z.number().int().nonnegative(),
  lastRefreshedAt: z.iso.datetime().optional(),
});
export type FeedListResponse = z.infer<typeof FeedListResponse>;

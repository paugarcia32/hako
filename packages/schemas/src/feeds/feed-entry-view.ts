import { z } from "zod";

export const feedEntryViews = ["unread", "all", "dismissed"] as const;
export const FeedEntryView = z.enum(feedEntryViews);
export type FeedEntryView = z.infer<typeof FeedEntryView>;

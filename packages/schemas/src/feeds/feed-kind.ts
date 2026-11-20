import { z } from "zod";

export const feedKinds = ["rss", "atom", "json", "youtube"] as const;
export const FeedKind = z.enum(feedKinds);
export type FeedKind = z.infer<typeof FeedKind>;

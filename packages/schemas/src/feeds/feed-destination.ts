import { z } from "zod";

export const feedDestinations = ["feeds", "inbox", "project"] as const;
export const FeedDestination = z.enum(feedDestinations);
export type FeedDestination = z.infer<typeof FeedDestination>;

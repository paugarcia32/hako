import { z } from "zod";

export const feedEntryOutcomes = ["none", "saved", "dismissed"] as const;
export const FeedEntryOutcome = z.enum(feedEntryOutcomes);
export type FeedEntryOutcome = z.infer<typeof FeedEntryOutcome>;

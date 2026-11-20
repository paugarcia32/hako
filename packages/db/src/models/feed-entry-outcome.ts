export const feedEntryOutcomes = ["none", "saved", "dismissed"] as const;
export type FeedEntryOutcome = (typeof feedEntryOutcomes)[number];

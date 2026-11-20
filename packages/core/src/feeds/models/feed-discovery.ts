import type { FeedCandidate } from "@hako/extractors";

export type FeedDiscovery = FeedCandidate & { existingFeedId?: string };

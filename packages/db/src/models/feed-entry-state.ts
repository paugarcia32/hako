import type { FeedEntryOutcome } from "./feed-entry-outcome.js";

export type FeedEntryState = {
  id: string;
  readAt?: Date;
  outcome: FeedEntryOutcome;
  outcomeAt?: Date;
  itemId?: string;
};

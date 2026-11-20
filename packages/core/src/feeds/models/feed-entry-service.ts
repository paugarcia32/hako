import type { Actor } from "../../auth/models/actor.js";
import type { FeedEntryList } from "./feed-entry-list.js";
import type { FeedEntryListFilter } from "./feed-entry-list-filter.js";
import type { SavedFeedEntry } from "./saved-feed-entry.js";

export type FeedEntryService = {
  list(filter: FeedEntryListFilter): FeedEntryList;
  markRead(actor: Actor, ids: string[], read: boolean): number;
  markAllRead(actor: Actor, before: Date, feedId?: string): number;
  dismiss(actor: Actor, ids: string[]): number;
  undismiss(actor: Actor, ids: string[]): number;
  save(actor: Actor, ids: string[], projectId?: string): SavedFeedEntry[];
};

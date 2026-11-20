import type { FeedEntryContent } from "./feed-entry-content.js";
import type { FeedEntryListQuery } from "./feed-entry-list-query.js";
import type { FeedEntryOutcome } from "./feed-entry-outcome.js";
import type { FeedEntryPage } from "./feed-entry-page.js";
import type { FeedEntryRecord } from "./feed-entry-record.js";
import type { FeedEntryRow } from "./feed-entry-row.js";
import type { FeedEntryState } from "./feed-entry-state.js";

export type FeedEntriesRepository = {
  findById(id: string): FeedEntryRecord | undefined;
  findByIds(ids: string[]): FeedEntryRecord[];
  // guid → entry id, for the guids this feed already has.
  findIdsByGuid(feedId: string, guids: string[]): Map<string, string>;
  list(query: FeedEntryListQuery): FeedEntryPage;
  insert(rows: FeedEntryRow[]): void;
  updateContent(id: string, content: FeedEntryContent, seenAt: Date): void;
  // After a 304: entries of the last document are still in the feed.
  markSeenSince(feedId: string, since: Date, seenAt: Date): void;
  states(ids: string[]): FeedEntryState[];
  restoreStates(states: FeedEntryState[]): void;
  // Ids whose read state changed.
  setRead(ids: string[], readAt: Date | undefined): string[];
  // Unread entries without an outcome fetched up to `before`; returns their ids.
  markAllRead(feedId: string | undefined, before: Date, readAt: Date): string[];
  setOutcome(ids: string[], outcome: FeedEntryOutcome, at: Date, itemId?: string): void;
  // Saved entries whose item was purged go back to having no outcome.
  resetForItems(itemIds: string[]): void;
  purgeOld(cutoff: Date): number;
  countUnread(): number;
};

import type { FeedPatch } from "./feed-patch.js";
import type { FeedRecord } from "./feed-record.js";
import type { FeedRow } from "./feed-row.js";
import type { FeedWithUnread } from "./feed-with-unread.js";

export type FeedsRepository = {
  findById(id: string): FeedRecord | undefined;
  findByUrl(url: string): FeedRecord | undefined;
  list(): FeedWithUnread[];
  insert(row: FeedRow): void;
  update(id: string, patch: FeedPatch): void;
  delete(id: string): void;
  listDueIds(now: Date): string[];
  reschedule(intervalMs: number, now: Date): void;
  lastSuccessAt(): Date | undefined;
};

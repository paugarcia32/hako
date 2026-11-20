import type { FeedPatch } from "./feed-patch.js";
import type { FeedRecord } from "./feed-record.js";
import type { FeedRow } from "./feed-row.js";
import type { FeedWithUnread } from "./feed-with-unread.js";

export type FeedsRepository = {
  findById(id: string): FeedRecord | undefined;
  findByUrl(url: string): FeedRecord | undefined;
  // By display title.
  list(): FeedWithUnread[];
  insert(row: FeedRow): void;
  update(id: string, patch: FeedPatch): void;
  delete(id: string): void;
  listDueIds(now: Date): string[];
  // Healthy feeds only: failing ones keep their backoff.
  reschedule(intervalMs: number, now: Date): void;
  lastSuccessAt(): Date | undefined;
};

import type { FeedDestination, FeedRecord } from "@hako/db";

export const failingAfter = 3;
export const initialUnreadEntries = 10;
export const entryRetentionDays = 30;
const maxBackoffMs = 24 * 60 * 60 * 1000;

export function feedDisplayTitle(feed: Pick<FeedRecord, "title" | "customTitle">): string {
  return feed.customTitle ?? feed.title;
}

// A project destination whose project is gone or in the trash behaves like "feeds".
export function effectiveDestination(feed: FeedRecord): FeedDestination {
  return feed.destination === "project" && !feed.project ? "feeds" : feed.destination;
}

export function isFailing(feed: Pick<FeedRecord, "consecutiveFailures">): boolean {
  return feed.consecutiveFailures >= failingAfter;
}

export function backoffMs(intervalMs: number, failures: number): number {
  return Math.min(intervalMs * 2 ** failures, maxBackoffMs);
}

import type { JobRequest } from "@hako/jobs";

export const refreshFeedJobType = "refresh_feed";
export const scheduleFeedRefreshJobType = "schedule_feed_refresh";
export const purgeFeedEntriesJobType = "purge_feed_entries";

export const scheduleFeedRefreshIntervalMs = 5 * 60 * 1000;
export const purgeFeedEntriesIntervalMs = 24 * 60 * 60 * 1000;

export function refreshFeedJob(feedId: string): JobRequest {
  return {
    type: refreshFeedJobType,
    payload: { feedId },
    dedupeKey: `feed:${feedId}`,
    target: { kind: "feed", id: feedId },
  };
}

// One per library, since each user picks how often their feeds refresh.
export function scheduleFeedRefreshJob(userId: string, runAt?: Date): JobRequest {
  return {
    type: scheduleFeedRefreshJobType,
    payload: {},
    dedupeKey: `${scheduleFeedRefreshJobType}:${userId}`,
    ...(runAt && { runAt }),
  };
}

export function purgeFeedEntriesJob(runAt?: Date): JobRequest {
  return {
    type: purgeFeedEntriesJobType,
    payload: {},
    dedupeKey: purgeFeedEntriesJobType,
    ...(runAt && { runAt }),
  };
}

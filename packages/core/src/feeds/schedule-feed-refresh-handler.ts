import type { JobHandler } from "@hako/jobs";
import { ScheduleFeedRefreshPayload } from "@hako/schemas";
import {
  refreshFeedJob,
  scheduleFeedRefreshIntervalMs,
  scheduleFeedRefreshJob,
} from "./feed-jobs.js";
import type { FeedJobsDeps } from "./models/feed-jobs-deps.js";

// Runs every few minutes; the dedupe key keeps at most one refresh job per feed queued.
export function createScheduleFeedRefreshHandler(
  deps: FeedJobsDeps,
): JobHandler<ScheduleFeedRefreshPayload> {
  return {
    payload: ScheduleFeedRefreshPayload,
    visibility: "internal",

    async run(_payload, { log }) {
      const due = deps.store.feeds.listDueIds(deps.now());
      const enqueued = due.filter((id) => deps.enqueue(refreshFeedJob(id))).length;
      if (enqueued > 0) log.debug({ enqueued }, "feed refreshes enqueued");
    },

    next() {
      return scheduleFeedRefreshJob(new Date(deps.now().getTime() + scheduleFeedRefreshIntervalMs));
    },
  };
}

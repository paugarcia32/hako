import type { JobHandler } from "@hako/jobs";
import { ScheduleFeedRefreshPayload } from "@hako/schemas";
import {
  refreshFeedJob,
  scheduleFeedRefreshIntervalMs,
  scheduleFeedRefreshJob,
} from "./feed-jobs.js";
import type { ScheduleFeedRefreshDeps } from "./models/schedule-feed-refresh-deps.js";

export function createScheduleFeedRefreshHandler(
  deps: ScheduleFeedRefreshDeps,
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
      return scheduleFeedRefreshJob(
        deps.userId,
        new Date(deps.now().getTime() + scheduleFeedRefreshIntervalMs),
      );
    },
  };
}

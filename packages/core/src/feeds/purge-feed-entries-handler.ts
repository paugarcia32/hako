import type { JobHandler } from "@hako/jobs";
import { PurgeFeedEntriesPayload } from "@hako/schemas";
import { purgeFeedEntriesIntervalMs, purgeFeedEntriesJob } from "./feed-jobs.js";
import { entryRetentionDays } from "./feed-rules.js";
import type { FeedJobsDeps } from "./models/feed-jobs-deps.js";

const dayMs = 24 * 60 * 60 * 1000;

export function createPurgeFeedEntriesHandler(
  deps: Omit<FeedJobsDeps, "enqueue">,
): JobHandler<PurgeFeedEntriesPayload> {
  return {
    payload: PurgeFeedEntriesPayload,
    visibility: "internal",

    async run(_payload, { log }) {
      const cutoff = new Date(deps.now().getTime() - entryRetentionDays * dayMs);
      const purged = deps.store.feedEntries.purgeOld(cutoff);
      if (purged > 0) log.info({ purged }, "old feed entries purged");
    },

    next() {
      return purgeFeedEntriesJob(new Date(deps.now().getTime() + purgeFeedEntriesIntervalMs));
    },
  };
}

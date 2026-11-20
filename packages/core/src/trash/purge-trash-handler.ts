import type { JobHandler } from "@hako/jobs";
import { PurgeTrashPayload } from "@hako/schemas";
import type { PurgeTrashHandlerDeps } from "./models/purge-trash-handler-deps.js";
import { purgeTrashIntervalMs, purgeTrashJob } from "./purge-trash-job.js";

// Self-rescheduling: each run queues the next one a day later (see JobHandler.next).
export function createPurgeTrashHandler(
  deps: PurgeTrashHandlerDeps,
): JobHandler<PurgeTrashPayload> {
  return {
    payload: PurgeTrashPayload,
    visibility: "internal",

    async run(_payload, { log }) {
      const purged = deps.trash.purgeExpired();
      if (purged > 0) log.info({ purged }, "expired trash purged");
    },

    next() {
      return purgeTrashJob(new Date(deps.now().getTime() + purgeTrashIntervalMs));
    },
  };
}

import type { JobHandler } from "@hako/jobs";
import { CleanupExportsPayload } from "@hako/schemas";
import { cleanupExportsJob } from "./export-jobs.js";
import { cleanupExportsIntervalMs } from "./export-limits.js";
import type { ExportRuntime } from "./models/export-runtime.js";

// Self-rescheduling: deletes the files of exports older than their retention.
export function createCleanupExportsHandler(
  deps: Pick<ExportRuntime, "store" | "files" | "now">,
): JobHandler<CleanupExportsPayload> {
  const { store } = deps;
  return {
    payload: CleanupExportsPayload,
    visibility: "internal",

    async run(_payload, { log }) {
      const now = deps.now();
      const expired = store.exports.listExpiredIds(now);
      for (const id of expired) {
        await deps.files.remove(id);
        store.exports.transition(id, ["done"], { status: "expired" }, now);
      }
      if (expired.length > 0) log.info({ expired: expired.length }, "old exports deleted");
    },

    next() {
      return cleanupExportsJob(new Date(deps.now().getTime() + cleanupExportsIntervalMs));
    },
  };
}

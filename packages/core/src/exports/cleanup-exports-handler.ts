import type { JobHandler } from "@hako/jobs";
import { CleanupExportsPayload } from "@hako/schemas";
import { idOfStored, orphanGraceMs } from "../common/stored-entries.js";
import { cleanupExportsJob } from "./export-jobs.js";
import { cleanupExportsIntervalMs } from "./export-limits.js";
import type { ExportRuntime } from "./models/export-runtime.js";

// Self-rescheduling: deletes the files of exports older than their retention, and files no
// queued, running or downloadable export owns (a cancelled or failed write, a crash).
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
      const owned = new Set(store.exports.listIdsIn(["queued", "running", "done"]));
      const graceCutoff = now.getTime() - orphanGraceMs;
      let removed = 0;
      for (const file of await deps.files.list()) {
        const id = idOfStored(file.name);
        if (owned.has(id) || file.modifiedAt.getTime() >= graceCutoff) continue;
        await deps.files.remove(id);
        removed++;
      }
      if (expired.length + removed > 0)
        log.info({ expired: expired.length, removed }, "old exports deleted");
    },

    next() {
      return cleanupExportsJob(new Date(deps.now().getTime() + cleanupExportsIntervalMs));
    },
  };
}

import type { JobHandler } from "@hako/jobs";
import { CleanupImportsPayload } from "@hako/schemas";
import { cleanupImportsJob } from "./import-jobs.js";
import {
  cleanupImportsIntervalMs,
  importEntriesRetentionMs,
  staleReadyImportMs,
} from "./import-limits.js";
import type { ImportRuntime } from "./models/import-runtime.js";

// Self-rescheduling: cancels imports left in the preview and drops old entries.
export function createCleanupImportsHandler(
  deps: ImportRuntime,
): JobHandler<CleanupImportsPayload> {
  const { store } = deps;
  return {
    payload: CleanupImportsPayload,
    visibility: "internal",

    async run(_payload, { log }) {
      const now = deps.now();
      const stale = store.imports.listIdsWithStatus(
        "ready",
        new Date(now.getTime() - staleReadyImportMs),
      );
      for (const id of stale) {
        if (
          store.imports.transition(id, ["ready"], { status: "cancelled", finishedAt: now }, now)
        ) {
          await deps.files.remove(id);
        }
      }
      const deleted = store.imports.deleteEntriesOfFinishedBefore(
        new Date(now.getTime() - importEntriesRetentionMs),
      );
      if (stale.length + deleted > 0)
        log.info({ cancelled: stale.length, deleted }, "imports cleaned up");
    },

    next() {
      return cleanupImportsJob(new Date(deps.now().getTime() + cleanupImportsIntervalMs));
    },
  };
}

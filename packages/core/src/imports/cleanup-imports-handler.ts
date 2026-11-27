import type { JobHandler } from "@hako/jobs";
import { CleanupImportsPayload } from "@hako/schemas";
import { idOfStored, orphanGraceMs } from "../common/stored-entries.js";
import { cleanupImportsJob } from "./import-jobs.js";
import {
  cleanupImportsIntervalMs,
  importEntriesRetentionMs,
  staleReadyImportMs,
} from "./import-limits.js";
import type { ImportRuntime } from "./models/import-runtime.js";

// Self-rescheduling: cancels imports left in the preview, drops old entries and removes uploaded
// files no open import needs (failed, finished or never inserted).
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
      const open = new Set(store.imports.listIdsIn(["reading", "ready", "running"]));
      const graceCutoff = now.getTime() - orphanGraceMs;
      let removed = 0;
      for (const file of await deps.files.list()) {
        const id = idOfStored(file.name);
        if (open.has(id) || file.modifiedAt.getTime() >= graceCutoff) continue;
        await deps.files.remove(id);
        removed++;
      }
      if (stale.length + deleted + removed > 0)
        log.info({ cancelled: stale.length, deleted, removed }, "imports cleaned up");
    },

    next() {
      return cleanupImportsJob(new Date(deps.now().getTime() + cleanupImportsIntervalMs));
    },
  };
}

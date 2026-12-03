import { AppError } from "@hako/errors";
import type { JobHandler } from "@hako/jobs";
import { ImportJobPayload } from "@hako/schemas";
import { actorOfRef } from "../activity/actor-of-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { continueOperation } from "../operations/continue-operation.js";
import { countLabel, quote } from "../operations/quote.js";
import { applyImportEntry, type ProjectIds } from "./import-entry-actions.js";
import { importChunkSize } from "./import-limits.js";
import type { ImportRuntime } from "./models/import-runtime.js";

// Every entry keeps its outcome, so a retry or a restart goes on from the first pending entry.
export function createRunImportHandler(deps: ImportRuntime): JobHandler<ImportJobPayload> {
  const { store } = deps;

  return {
    payload: ImportJobPayload,
    visibility: "user",
    cancellable: true,

    async run({ importId }, { log, progress, signal }) {
      const found = store.imports.findById(importId);
      if (found?.status !== "running" || !found.options || !found.operationId) return;
      const { options, operationId } = found;
      const actor = actorOfRef(store, found.createdBy);
      const total = found.preview?.counts.total ?? 0;
      const projects: ProjectIds = new Map();

      for (;;) {
        signal.throwIfAborted();
        if (store.imports.findById(importId)?.status !== "running") return;
        const chunk = store.imports.listPendingEntries(importId, importChunkSize);
        if (chunk.length === 0) break;
        continueOperation(deps, actor, operationId, (op) => {
          for (const entry of chunk) {
            let result: ReturnType<typeof applyImportEntry>;
            try {
              result = applyImportEntry(op, deps.enqueue, entry, options, projects);
            } catch (err) {
              if (!(err instanceof AppError)) throw err;
              result = { outcome: "failed", errorCode: err.code };
            }
            op.repos.imports.setEntryResult(entry.id, result);
          }
        });
        const pending = store.imports.countOutcomes(importId).pending;
        progress({ step: "import.items", done: total - pending, total });
        // Lets requests, other jobs and a cancel run between chunks.
        await new Promise((resolve) => setImmediate(resolve));
      }

      const results = store.imports.countOutcomes(importId);
      const finished = continueOperation(deps, actor, operationId, (op) => {
        const now = deps.now();
        if (
          !op.repos.imports.transition(
            importId,
            ["running"],
            { status: "done", finishedAt: now },
            now,
          )
        ) {
          return false;
        }
        const added = results.created + results.restored;
        op.setLabel(`Imported ${countLabel(added, "item")} from ${quote(found.filename)}`);
        recordActivity(op, {
          action: "import.completed",
          targetKind: "import",
          targetId: importId,
          data: { filename: found.filename, ...results },
        });
        return true;
      });
      if (!finished) return;
      await deps.files.remove(importId);
      log.info({ importId, ...results }, "import done");
    },

    onFailed({ importId }, failure, repos) {
      const now = deps.now();
      repos.imports.transition(
        importId,
        ["running"],
        { status: "failed", errorCode: failure.code, finishedAt: now },
        now,
      );
    },
  };
}

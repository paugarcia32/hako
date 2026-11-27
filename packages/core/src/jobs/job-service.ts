import type { JobRecord, JobView, Repositories } from "@hako/db";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, notFound } from "../errors.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { countLabel, quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { decodeJobCursor, encodeJobCursor } from "./job-cursor.js";
import type { JobPage } from "./models/job-page.js";
import type { JobService } from "./models/job-service.js";
import type { JobServiceDeps } from "./models/job-service-deps.js";

const defaultPageSize = 50;

export function createJobService(deps: JobServiceDeps): JobService {
  const { store, catalog } = deps;

  // Internal jobs are never shown, so they don't exist as far as the API is concerned.
  function requireView(repos: Repositories, id: string): JobView {
    const job = repos.jobs.findView(id, deps.now());
    if (!job || !catalog.userTypes().includes(job.type)) throw notFound("job", id);
    return job;
  }

  function targetLabel(job: JobView): string {
    return job.targetTitle ?? job.targetUrl ?? job.type;
  }

  // Returns the job that now does the work: this one, or another active one with its dedupe key.
  function requeue(op: OperationScope, job: JobView): JobView {
    const { repos } = op;
    const other = job.dedupeKey && repos.jobs.findActiveByDedupeKey(job.dedupeKey);
    if (other) return requireView(repos, other.id);
    repos.jobs.requeue(job.id, deps.now());
    catalog.runHook("onRetry", job, repos);
    if (job.target.kind === "item" && job.target.id) {
      recordActivity(op, {
        action: "item.refetch_requested",
        targetKind: "item",
        targetId: job.target.id,
        data: { jobId: job.id, ...(job.targetUrl && { url: job.targetUrl }) },
      });
    } else {
      recordActivity(op, {
        action: "job.retried",
        targetKind: "job",
        targetId: job.id,
        data: { type: job.type },
      });
    }
    return requireView(repos, job.id);
  }

  function recordJobAction(
    op: OperationScope,
    action: "job.cancelled" | "job.dismissed",
    job: JobRecord,
  ) {
    recordActivity(op, {
      action,
      targetKind: "job",
      targetId: job.id,
      data: {
        type: job.type,
        target: { kind: job.target.kind, ...(job.target.id && { id: job.target.id }) },
      },
    });
  }

  return {
    summary() {
      const types = catalog.userTypes();
      return {
        ...store.jobs.counts(types),
        workers: catalog.workers,
        batches: store.jobs.listActiveBatches(types),
      };
    },

    list(filter) {
      const userTypes = catalog.userTypes();
      const types = filter.type ? userTypes.filter((t) => t === filter.type) : userTypes;
      const page = store.jobs.list({
        types,
        group: filter.status,
        limit: filter.limit ?? defaultPageSize,
        now: deps.now(),
        ...(filter.itemId && { target: { kind: "item", id: filter.itemId } }),
        ...(filter.batchId && { batchId: filter.batchId }),
        ...(filter.cursor && { cursor: decodeJobCursor(filter.cursor) }),
      });
      const result: JobPage = { jobs: page.jobs };
      if (page.nextCursor) result.nextCursor = encodeJobCursor(page.nextCursor);
      return result;
    },

    get(id) {
      return requireView(store, id);
    },

    retry(actor, id) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Retried job", (op) => {
        const job = requireView(op.repos, id);
        if (job.status !== "failed" && job.status !== "cancelled") {
          throw new ConflictError(
            "job_not_retryable",
            "Only failed or cancelled jobs can be retried",
            {
              id,
              status: job.state,
            },
          );
        }
        op.setLabel(`Retried ${quote(targetLabel(job))}`);
        return requeue(op, job);
      });
    },

    retryFailed(actor, filter = {}) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Retried failed jobs", (op) => {
        const userTypes = catalog.userTypes();
        const types = filter.type ? userTypes.filter((t) => t === filter.type) : userTypes;
        let retried = 0;
        for (const id of op.repos.jobs.listFailedIds(types, filter.batchId)) {
          const job = requireView(op.repos, id);
          if (requeue(op, job).id === job.id) retried++;
        }
        op.setLabel(`Retried ${countLabel(retried, "job")}`);
        return { retried };
      });
    },

    cancel(actor, id) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Cancelled job", (op) => {
        const { repos } = op;
        const job = requireView(repos, id);
        if (job.status === "running") {
          if (!catalog.isCancellable(job.type)) {
            throw new ConflictError("job_running", "A running job can't be cancelled", { id });
          }
          // The runner aborts the job within a second; it ends as cancelled there.
          if (!repos.jobs.requestCancel(id, deps.now())) return job;
        } else if (!repos.jobs.cancel(id, deps.now())) {
          throw new ConflictError("job_not_cancellable", "Only queued jobs can be cancelled", {
            id,
            status: job.state,
          });
        }
        op.setLabel(`Cancelled ${quote(targetLabel(job))}`);
        catalog.runHook("onCancel", job, repos);
        recordJobAction(op, "job.cancelled", job);
        return requireView(repos, id);
      });
    },

    dismiss(actor, id) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Dismissed job", (op) => {
        const { repos } = op;
        const job = requireView(repos, id);
        if (job.status !== "failed") {
          throw new ConflictError("job_not_dismissable", "Only failed jobs can be dismissed", {
            id,
            status: job.state,
          });
        }
        if (!repos.jobs.dismiss(id, deps.now())) return job;
        op.setLabel(`Dismissed ${quote(targetLabel(job))}`);
        catalog.runHook("onDismiss", job, repos);
        recordJobAction(op, "job.dismissed", job);
        return requireView(repos, id);
      });
    },
  };
}

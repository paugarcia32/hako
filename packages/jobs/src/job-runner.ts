import type { JobRecord } from "@hako/db";
import { AppError, ValidationError } from "@hako/errors";
import type { JobContext } from "./models/job-context.js";
import type { JobFailure } from "./models/job-failure.js";
import type { JobRunner } from "./models/job-runner.js";
import type { JobRunnerDeps } from "./models/job-runner-deps.js";
import type { RegisteredHandler } from "./models/registered-handler.js";

const defaultMaxAttempts = 3;
const doneRetentionMs = 7 * 24 * 60 * 60 * 1000;
const cleanupIntervalMs = 6 * 60 * 60 * 1000;

export const defaultBackoffMs = (attempt: number) => 30_000 * 2 ** (attempt - 1);

function toFailure(err: unknown): JobFailure {
  if (err instanceof AppError) return { code: err.code, message: err.message };
  return { code: "unexpected_error", message: err instanceof Error ? err.message : String(err) };
}

// Unknown errors may be transient (a locked DB, a flaky socket), so they get retried.
function isRetryable(err: unknown): boolean {
  return err instanceof AppError ? err.retryable : true;
}

export function createJobRunner(deps: JobRunnerDeps): JobRunner {
  const { jobs, log, now } = deps;
  const concurrency = deps.concurrency ?? 2;
  const pollIntervalMs = deps.pollIntervalMs ?? 1000;
  const shutdownTimeoutMs = deps.shutdownTimeoutMs ?? 10_000;
  const backoffMs = deps.backoffMs ?? defaultBackoffMs;

  const handlers = new Map<string, RegisteredHandler>();
  const active = new Set<Promise<void>>();
  let running = false;
  let pollTimer: NodeJS.Timeout | undefined;
  let cleanupTimer: NodeJS.Timeout | undefined;

  function schedule(delayMs: number) {
    if (!running) return;
    clearTimeout(pollTimer);
    pollTimer = setTimeout(() => {
      fill();
      schedule(pollIntervalMs);
    }, delayMs);
    pollTimer.unref();
  }

  function cleanup() {
    const deleted = jobs.deleteDoneBefore(new Date(now().getTime() - doneRetentionMs));
    if (deleted > 0) log.debug({ deleted }, "old jobs deleted");
  }

  function failFinally(job: JobRecord, handler: RegisteredHandler, ctx: JobContext, err: unknown) {
    const failure = toFailure(err);
    jobs.fail(job.id, `${failure.code}: ${failure.message}`, now());
    ctx.log.warn({ err }, "job failed");
    try {
      handler.onFailed(job.payload, failure, ctx);
    } catch (hookErr) {
      ctx.log.error({ err: hookErr }, "job failure hook failed");
    }
  }

  function enqueueNext(job: JobRecord, handler: RegisteredHandler, ctx: JobContext) {
    try {
      const next = handler.next(job.payload, ctx);
      if (next) runner.enqueue(next);
    } catch (err) {
      ctx.log.error({ err }, "next job could not be scheduled");
    }
  }

  async function execute(job: JobRecord, handler: RegisteredHandler) {
    const ctx: JobContext = {
      jobId: job.id,
      attempt: job.attempts,
      log: log.child({ jobId: job.id, jobType: job.type, attempt: job.attempts }),
    };
    const startedAt = performance.now();
    ctx.log.debug("job claimed");
    try {
      await handler.run(job.payload, ctx);
    } catch (err) {
      if (isRetryable(err) && job.attempts < job.maxAttempts) {
        const failure = toFailure(err);
        const runAt = new Date(now().getTime() + backoffMs(job.attempts));
        jobs.retry(job.id, runAt, `${failure.code}: ${failure.message}`, now());
        ctx.log.info({ err, retryAt: runAt.toISOString() }, "job failed, will retry");
      } else {
        failFinally(job, handler, ctx, err);
        enqueueNext(job, handler, ctx);
      }
      return;
    }
    jobs.complete(job.id, now());
    enqueueNext(job, handler, ctx);
    ctx.log.debug({ durationMs: Math.round(performance.now() - startedAt) }, "job done");
  }

  function launch(job: JobRecord, handler: RegisteredHandler) {
    const task = execute(job, handler)
      .catch((err: unknown) => {
        // The job row could not be updated; recovery at the next startup picks it up again.
        log.error({ err, jobId: job.id }, "job runner error");
      })
      .finally(() => {
        active.delete(task);
        schedule(0);
      });
    active.add(task);
  }

  function fill() {
    while (active.size < concurrency) {
      const job = jobs.claimNext([...handlers.keys()], now());
      const handler = job && handlers.get(job.type);
      if (!job || !handler) return;
      launch(job, handler);
    }
  }

  const runner: JobRunner = {
    register(type, handler) {
      handlers.set(type, {
        async run(payload, ctx) {
          const parsed = handler.payload.safeParse(payload);
          if (!parsed.success) {
            throw new ValidationError("invalid_job_payload", "The job payload is not valid", {
              issues: parsed.error.issues,
            });
          }
          await handler.run(parsed.data, ctx);
        },
        onFailed(payload, failure, ctx) {
          const parsed = handler.payload.safeParse(payload);
          if (parsed.success) handler.onFailed?.(parsed.data, failure, ctx);
        },
        next(payload, ctx) {
          const parsed = handler.payload.safeParse(payload);
          return parsed.success ? handler.next?.(parsed.data, ctx) : undefined;
        },
      });
    },

    enqueue(request, repo = jobs) {
      const at = now();
      const id = deps.newId();
      const inserted = repo.insert({
        id,
        type: request.type,
        payload: request.payload,
        ...(request.dedupeKey !== undefined && { dedupeKey: request.dedupeKey }),
        maxAttempts: request.maxAttempts ?? defaultMaxAttempts,
        runAt: request.runAt ?? at,
        createdAt: at,
      });
      if (inserted) {
        log.debug({ jobId: id, jobType: request.type }, "job enqueued");
        // A timer instead of claiming now: inside a transaction the row is not committed yet.
        schedule(0);
      }
      return inserted;
    },

    recover() {
      const requeued = jobs.requeueRunning(now());
      if (requeued > 0) log.info({ requeued }, "interrupted jobs requeued");
      cleanup();
    },

    start() {
      running = true;
      schedule(0);
      cleanupTimer = setInterval(cleanup, cleanupIntervalMs);
      cleanupTimer.unref();
    },

    async stop() {
      running = false;
      clearTimeout(pollTimer);
      clearInterval(cleanupTimer);
      if (active.size === 0) return;
      let timeout: NodeJS.Timeout | undefined;
      const timedOut = new Promise<boolean>((resolve) => {
        timeout = setTimeout(() => resolve(true), shutdownTimeoutMs);
      });
      const finished = Promise.allSettled([...active]).then(() => false);
      if (await Promise.race([finished, timedOut])) {
        log.warn({ running: active.size }, "jobs still running at shutdown");
      }
      clearTimeout(timeout);
    },

    async runDue() {
      fill();
      while (active.size > 0) {
        await Promise.race(active);
        fill();
      }
    },
  };

  return runner;
}

import type { JobProgress, JobRecord, Store } from "@hako/db";
import { AppError, ValidationError } from "@hako/errors";
import type { JobContext } from "./models/job-context.js";
import type { JobFailure } from "./models/job-failure.js";
import type { JobHandler } from "./models/job-handler.js";
import type { JobRegistration } from "./models/job-registration.js";
import type { JobRunner } from "./models/job-runner.js";
import type { JobRunnerDeps } from "./models/job-runner-deps.js";
import type { RegisteredHandler } from "./models/registered-handler.js";

const defaultMaxAttempts = 3;
const day = 24 * 60 * 60 * 1000;
const doneRetentionMs = 7 * day;
const failedRetentionMs = 30 * day;
const cleanupIntervalMs = 6 * 60 * 60 * 1000;
const interrupted: JobFailure = {
  code: "job_interrupted",
  message: "The server stopped during the job's last attempt",
};
const withoutOwner: JobFailure = {
  code: "job_without_owner",
  message: "The job belongs to a library but names no user",
};

export const defaultBackoffMs = (attempt: number) => 30_000 * 2 ** (attempt - 1);

function toFailure(err: unknown): JobFailure {
  if (err instanceof AppError) {
    const details = err.publicDetails();
    return { code: err.code, message: err.message, ...(details && { details }) };
  }
  return { code: "unknown", message: err instanceof Error ? err.message : String(err) };
}

// Unknown errors may be transient (a locked DB, a flaky socket), so they get retried.
function isRetryable(err: unknown): boolean {
  return err instanceof AppError ? err.retryable : true;
}

function registered<T>(handler: JobHandler<T>): RegisteredHandler {
  return {
    visibility: handler.visibility,
    cancellable: handler.cancellable ?? false,
    async run(payload, ctx) {
      const parsed = handler.payload.safeParse(payload);
      if (!parsed.success) {
        throw new ValidationError("invalid_job_payload", "The job payload is not valid", {
          issues: parsed.error.issues,
        });
      }
      await handler.run(parsed.data, ctx);
    },
    onFailed(payload, failure, repos, ctx) {
      const parsed = handler.payload.safeParse(payload);
      if (parsed.success) handler.onFailed?.(parsed.data, failure, repos, ctx);
    },
    next(payload, ctx) {
      const parsed = handler.payload.safeParse(payload);
      return parsed.success ? handler.next?.(parsed.data, ctx) : undefined;
    },
    hook(name, payload, repos) {
      const parsed = handler.payload.safeParse(payload);
      if (parsed.success) handler.hooks?.[name]?.(parsed.data, repos);
    },
  };
}

export function createJobRunner(deps: JobRunnerDeps): JobRunner {
  const { stores, log, now } = deps;
  const { jobs } = stores.all;
  const concurrency = deps.concurrency ?? 2;
  const pollIntervalMs = deps.pollIntervalMs ?? 1000;
  const shutdownTimeoutMs = deps.shutdownTimeoutMs ?? 10_000;
  const progressIntervalMs = deps.progressIntervalMs ?? 1000;
  const backoffMs = deps.backoffMs ?? defaultBackoffMs;
  const lowPriorityWorkers = deps.lowPriorityWorkers ?? Math.max(1, concurrency - 1);

  const handlers = new Map<string, JobRegistration>();
  const active = new Set<Promise<void>>();
  const cancellable = new Map<string, AbortController>();
  let lowPriorityRunning = 0;
  let running = false;
  let pollTimer: NodeJS.Timeout | undefined;
  let cleanupTimer: NodeJS.Timeout | undefined;

  function schedule(delayMs: number) {
    if (!running) return;
    clearTimeout(pollTimer);
    pollTimer = setTimeout(() => {
      abortCancelRequested();
      fill();
      schedule(pollIntervalMs);
    }, delayMs);
    pollTimer.unref();
  }

  function abortCancelRequested() {
    if (cancellable.size === 0) return;
    try {
      for (const id of jobs.listCancelRequested([...cancellable.keys()])) {
        cancellable.get(id)?.abort();
      }
    } catch (err) {
      log.warn({ err }, "cancel requests could not be read");
    }
  }

  function cleanup() {
    const at = now().getTime();
    const done = jobs.deleteDoneBefore(new Date(at - doneRetentionMs));
    const failed = jobs.deleteFailedOrCancelledBefore(new Date(at - failedRetentionMs));
    if (done + failed > 0) log.debug({ done, failed }, "old jobs deleted");
  }

  function progressReporter(job: JobRecord) {
    let state: JobProgress = {};
    let lastWriteAt = Number.NEGATIVE_INFINITY;
    let timer: NodeJS.Timeout | undefined;
    let stopped = false;

    function write() {
      clearTimeout(timer);
      timer = undefined;
      if (stopped) return;
      lastWriteAt = now().getTime();
      try {
        jobs.setProgress(job.id, state);
      } catch (err) {
        // Progress is only informative; the job keeps running without it.
        log.warn({ err, jobId: job.id }, "job progress could not be saved");
      }
    }

    return {
      report(update: JobProgress) {
        state = { ...state, ...update };
        const wait = lastWriteAt + progressIntervalMs - now().getTime();
        if (wait <= 0) write();
        else if (!timer) {
          timer = setTimeout(write, wait);
          timer.unref();
        }
      },
      stop() {
        stopped = true;
        clearTimeout(timer);
      },
    };
  }

  function storeOf(job: JobRecord): Store {
    return job.userId === undefined ? stores.all : stores.forUser(job.userId);
  }

  function handlerOf(job: JobRecord): RegisteredHandler | undefined {
    const registration = handlers.get(job.type);
    if (registration?.kind !== "user") return registration?.handler;
    if (job.userId === undefined) return undefined;
    let handler = registration.byUser.get(job.userId);
    if (!handler) {
      handler = registration.make(job.userId);
      registration.byUser.set(job.userId, handler);
    }
    return handler;
  }

  function contextOf(
    job: JobRecord,
    signal: AbortSignal,
    progress: JobContext["progress"],
  ): JobContext {
    return {
      jobId: job.id,
      attempt: job.attempts,
      log: log.child({ jobId: job.id, jobType: job.type, attempt: job.attempts }),
      progress,
      signal,
    };
  }

  function enqueueNext(job: JobRecord, handler: RegisteredHandler, ctx: JobContext) {
    try {
      storeOf(job).transaction((repos) => {
        const next = handler.next(job.payload, ctx);
        if (next) runner.enqueue(next, repos.jobs);
      });
    } catch (err) {
      ctx.log.error({ err }, "next job could not be scheduled");
    }
  }

  function failFinally(
    job: JobRecord,
    handler: RegisteredHandler | undefined,
    ctx: JobContext,
    failure: JobFailure,
  ) {
    const store = storeOf(job);
    store.transaction((repos) => {
      if (!repos.jobs.fail(job.id, failure, now()) || !handler) return;
      try {
        store.transaction((hookRepos) => handler.onFailed(job.payload, failure, hookRepos, ctx));
      } catch (hookErr) {
        ctx.log.error({ err: hookErr }, "job failure hook failed");
      }
      enqueueNext(job, handler, ctx);
    });
  }

  function complete(job: JobRecord, handler: RegisteredHandler, ctx: JobContext) {
    storeOf(job).transaction((repos) => {
      if (repos.jobs.complete(job.id, now())) enqueueNext(job, handler, ctx);
    });
  }

  async function execute(job: JobRecord, handler: RegisteredHandler) {
    const progress = progressReporter(job);
    const controller = new AbortController();
    if (handler.cancellable) cancellable.set(job.id, controller);
    const ctx = contextOf(job, controller.signal, progress.report);
    const startedAt = performance.now();
    ctx.log.debug("job claimed");
    try {
      await handler.run(job.payload, ctx);
    } catch (err) {
      progress.stop();
      if (controller.signal.aborted) {
        jobs.markCancelled(job.id, now());
        ctx.log.info("job cancelled");
      } else if (isRetryable(err) && job.attempts < job.maxAttempts) {
        const failure = toFailure(err);
        const runAt = new Date(now().getTime() + backoffMs(job.attempts));
        jobs.retry(job.id, runAt, failure, now());
        ctx.log.info({ err, retryAt: runAt.toISOString() }, "job failed, will retry");
      } else {
        failFinally(job, handler, ctx, toFailure(err));
        ctx.log.warn({ err }, "job failed");
      }
      return;
    }
    progress.stop();
    complete(job, handler, ctx);
    ctx.log.debug({ durationMs: Math.round(performance.now() - startedAt) }, "job done");
  }

  function launch(job: JobRecord, handler: RegisteredHandler) {
    const lowPriority = job.priority < 0;
    if (lowPriority) lowPriorityRunning++;
    const task = execute(job, handler)
      .catch((err: unknown) => {
        // The job row could not be updated; recovery at the next startup picks it up again.
        log.error({ err, jobId: job.id }, "job runner error");
      })
      .finally(() => {
        cancellable.delete(job.id);
        if (lowPriority) lowPriorityRunning--;
        active.delete(task);
        schedule(0);
      });
    active.add(task);
  }

  function fill() {
    while (active.size < concurrency) {
      const minPriority = lowPriorityRunning >= lowPriorityWorkers ? 0 : undefined;
      const job = jobs.claimNext([...handlers.keys()], now(), minPriority);
      if (!job) return;
      const handler = handlerOf(job);
      if (!handler) {
        const ctx = contextOf(job, new AbortController().signal, () => {});
        failFinally(job, undefined, ctx, withoutOwner);
        ctx.log.error("job of a library without its user");
        continue;
      }
      launch(job, handler);
    }
  }

  const runner: JobRunner = {
    workers: concurrency,

    register(type, handler) {
      handlers.set(type, {
        kind: "instance",
        handler: registered(handler),
        visibility: handler.visibility,
        cancellable: handler.cancellable ?? false,
      });
    },

    registerForUser(type, make, { visibility, cancellable = false }) {
      handlers.set(type, {
        kind: "user",
        make(userId) {
          const handler = make(userId);
          if (handler.visibility !== visibility || (handler.cancellable ?? false) !== cancellable) {
            throw new Error(`The ${type} handler doesn't match the options it was registered with`);
          }
          return registered(handler);
        },
        byUser: new Map(),
        visibility,
        cancellable,
      });
    },

    userTypes() {
      return [...handlers].filter(([, h]) => h.visibility === "user").map(([type]) => type);
    },

    isCancellable(type) {
      return handlers.get(type)?.cancellable ?? false;
    },

    runHook(name, job, repos) {
      handlerOf(job)?.hook(name, job.payload, repos);
    },

    enqueue(request, repo = jobs) {
      const at = now();
      const id = deps.newId();
      const inserted = repo.insert({
        id,
        type: request.type,
        payload: request.payload,
        ...(request.dedupeKey !== undefined && { dedupeKey: request.dedupeKey }),
        ...(request.target !== undefined && { target: request.target }),
        ...(request.batchId !== undefined && { batchId: request.batchId }),
        ...(request.priority !== undefined && { priority: request.priority }),
        maxAttempts: request.maxAttempts ?? defaultMaxAttempts,
        runAt: request.runAt ?? at,
        createdAt: at,
      });
      if (inserted) {
        if (request.dedupeKey !== undefined) repo.dismissFailedWithDedupeKey(request.dedupeKey, at);
        log.debug({ jobId: id, jobType: request.type }, "job enqueued");
        // A timer instead of claiming now: inside a transaction the row is not committed yet.
        schedule(0);
      }
      return inserted;
    },

    enqueueFor(userId) {
      return (request, repo = stores.forUser(userId).jobs) => runner.enqueue(request, repo);
    },

    recover() {
      const requeued = jobs.requeueRunning(now());
      if (requeued > 0) log.info({ requeued }, "interrupted jobs requeued");
      for (const job of jobs.listRunning()) {
        const ctx = contextOf(job, new AbortController().signal, () => {});
        failFinally(job, handlerOf(job), ctx, interrupted);
        ctx.log.warn("job interrupted on its last attempt");
      }
      cleanup();
    },

    cleanup,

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

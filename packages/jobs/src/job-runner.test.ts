import { createLibraryStores } from "@hako/db";
import { createTestDb, insertTestUser } from "@hako/db/testing";
import { ExternalError, ValidationError } from "@hako/errors";
import { pino } from "pino";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { z } from "zod";
import { createJobRunner } from "./job-runner.js";
import type { JobFailure } from "./models/job-failure.js";

const Payload = z.object({ n: z.number() });

function setUp(
  options: { concurrency?: number; lowPriorityWorkers?: number; pollIntervalMs?: number } = {},
) {
  const { db } = createTestDb();
  const stores = createLibraryStores(db);
  const store = stores.all;
  let time = Date.parse("2026-01-01T00:00:00.000Z");
  let seq = 0;
  const runner = createJobRunner({
    stores,
    log: pino({ level: "silent" }),
    now: () => new Date(time),
    newId: () => `job-${++seq}`,
    backoffMs: (attempt) => 1000 * attempt,
    ...options,
  });
  onTestFinished(() => runner.stop());
  const failures: JobFailure[] = [];
  return {
    db,
    stores,
    store,
    runner,
    failures,
    advance(ms: number) {
      time += ms;
    },
    registerFailing(error: () => Error) {
      const attempts: number[] = [];
      runner.register("work", {
        payload: Payload,
        visibility: "user",
        async run(_payload, ctx) {
          attempts.push(ctx.attempt);
          throw error();
        },
        onFailed: (_payload, failure) => failures.push(failure),
      });
      return attempts;
    },
  };
}

describe("jobRunner", () => {
  it("runs a due job with its parsed payload and marks it done", async () => {
    const { runner, store } = setUp();
    const seen: number[] = [];
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      run: async ({ n }) => {
        seen.push(n);
      },
    });

    runner.enqueue({ type: "work", payload: { n: 7 } });
    await runner.runDue();

    expect(seen).toEqual([7]);
    expect(store.jobs.findById("job-1")).toMatchObject({ status: "done", attempts: 1 });
  });

  it("retries with backoff and calls onFailed once after the last attempt", async () => {
    const { runner, store, failures, advance, registerFailing } = setUp();
    const attempts = registerFailing(() => new ExternalError("fetch_timeout", "Timed out"));
    runner.enqueue({ type: "work", payload: { n: 1 } });

    await runner.runDue();
    expect(store.jobs.findById("job-1")).toMatchObject({
      status: "queued",
      lastError: "fetch_timeout: Timed out",
    });

    advance(999);
    await runner.runDue();
    expect(attempts).toEqual([1]);

    advance(1);
    await runner.runDue();
    advance(2000);
    await runner.runDue();

    expect(attempts).toEqual([1, 2, 3]);
    expect(store.jobs.findById("job-1")?.status).toBe("failed");
    expect(failures).toEqual([{ code: "fetch_timeout", message: "Timed out" }]);
  });

  it("fails a non-retryable error at once", async () => {
    const { runner, store, failures, registerFailing } = setUp();
    const attempts = registerFailing(
      () => new ExternalError("fetch_http_4xx", "Not found", {}, { retryable: false }),
    );
    runner.enqueue({ type: "work", payload: { n: 1 } });

    await runner.runDue();

    expect(attempts).toEqual([1]);
    expect(store.jobs.findById("job-1")?.status).toBe("failed");
    expect(failures.map((f) => f.code)).toEqual(["fetch_http_4xx"]);
  });

  it("retries unexpected errors", async () => {
    const { runner, store, registerFailing } = setUp();
    registerFailing(() => new Error("database is locked"));
    runner.enqueue({ type: "work", payload: { n: 1 } });

    await runner.runDue();

    expect(store.jobs.findById("job-1")).toMatchObject({
      status: "queued",
      lastError: "unknown: database is locked",
    });
  });

  it("fails a job with an invalid payload without running it", async () => {
    const { runner, store, failures, registerFailing } = setUp();
    const attempts = registerFailing(() => new ValidationError("x", "x"));
    runner.enqueue({ type: "work", payload: { n: "not a number" } });

    await runner.runDue();

    expect(attempts).toEqual([]);
    expect(store.jobs.findById("job-1")).toMatchObject({ status: "failed" });
    expect(store.jobs.findById("job-1")?.lastError).toMatch(/^invalid_job_payload/);
    expect(failures).toEqual([]);
  });

  it("requeues jobs left running by a previous process and runs them", async () => {
    const { runner, store } = setUp();
    runner.enqueue({ type: "work", payload: { n: 1 } });
    store.jobs.claimNext(["work"], new Date("2026-01-01T00:00:00.000Z"));
    const seen: number[] = [];
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      run: async ({ n }) => {
        seen.push(n);
      },
    });

    await runner.runDue();
    expect(seen).toEqual([]);

    runner.recover();
    await runner.runDue();

    expect(seen).toEqual([1]);
    expect(store.jobs.findById("job-1")).toMatchObject({ status: "done", attempts: 2 });
  });

  it("does not enqueue a second job while one with the same dedupe key is in flight", () => {
    const { runner } = setUp();
    const request = { type: "work", payload: { n: 1 }, dedupeKey: "work:1" };

    expect(runner.enqueue(request)).toBe(true);
    expect(runner.enqueue(request)).toBe(false);
  });

  it("enqueues a handler's next job after it is done, reusing the dedupe key", async () => {
    const { runner, store, advance } = setUp();
    const day = 24 * 60 * 60 * 1000;
    const runs: number[] = [];
    runner.register("daily", {
      payload: Payload,
      visibility: "user",
      run: async ({ n }) => {
        runs.push(n);
      },
      next: ({ n }) => ({
        type: "daily",
        payload: { n: n + 1 },
        dedupeKey: "daily",
        runAt: new Date(Date.parse("2026-01-01T00:00:00.000Z") + (n + 1) * day),
      }),
    });

    runner.enqueue({ type: "daily", payload: { n: 0 }, dedupeKey: "daily" });
    await runner.runDue();
    expect(runs).toEqual([0]);
    expect(runner.enqueue({ type: "daily", payload: { n: 9 }, dedupeKey: "daily" })).toBe(false);

    advance(day);
    await runner.runDue();

    expect(runs).toEqual([0, 1]);
    expect(store.jobs.findById("job-4")).toMatchObject({ status: "queued", payload: { n: 2 } });
  });

  it("runs at most `concurrency` jobs at the same time", async () => {
    const { runner } = setUp({ concurrency: 2 });
    let running = 0;
    let peak = 0;
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      async run() {
        running++;
        peak = Math.max(peak, running);
        await new Promise((resolve) => setImmediate(resolve));
        running--;
      },
    });
    for (const n of [1, 2, 3, 4, 5]) runner.enqueue({ type: "work", payload: { n } });

    await runner.runDue();

    expect(peak).toBe(2);
  });

  it("requires a visibility and lists only the types shown to the user", () => {
    const { runner } = setUp();
    const run = async () => {};
    // @ts-expect-error every job type must say whether the user sees it
    runner.register("hidden", { payload: Payload, run });
    runner.register("shown", { payload: Payload, visibility: "user", run });
    runner.register("internal", { payload: Payload, visibility: "internal", run });

    expect(runner.userTypes()).toEqual(["shown"]);
  });

  it("stores the target, when the job started and when it finished", async () => {
    const { runner, store, advance } = setUp();
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      run: async () => advance(500),
    });

    runner.enqueue({ type: "work", payload: { n: 1 }, target: { kind: "item", id: "item-1" } });
    await runner.runDue();

    expect(store.jobs.findById("job-1")).toMatchObject({
      target: { kind: "item", id: "item-1" },
      startedAt: new Date("2026-01-01T00:00:00.000Z"),
      finishedAt: new Date("2026-01-01T00:00:00.500Z"),
    });
  });

  it("stores an error's code and public details, and `unknown` for plain errors", async () => {
    const { runner, store } = setUp();
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      async run({ n }) {
        if (n === 2) throw new Error("socket hang up");
        throw new ExternalError(
          "fetch_http_4xx",
          "Refused",
          { url: "https://medium.com/@me/secret?token=x", httpStatus: 403, host: "medium.com" },
          { retryable: false, publicFields: ["httpStatus", "host"] },
        );
      },
    });

    runner.enqueue({ type: "work", payload: { n: 1 } });
    runner.enqueue({ type: "work", payload: { n: 2 }, maxAttempts: 1 });
    await runner.runDue();

    expect(store.jobs.findById("job-1")).toMatchObject({
      status: "failed",
      error: { code: "fetch_http_4xx", details: { httpStatus: 403, host: "medium.com" } },
      lastError: "fetch_http_4xx: Refused",
    });
    expect(store.jobs.findById("job-2")?.error).toEqual({ code: "unknown" });
    expect(store.jobs.findById("job-2")?.lastError).toBe("unknown: socket hang up");
  });

  it("writes progress at most once per interval and still writes the last report", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const { runner, store, advance } = setUp();
    let release = () => {};
    let reported = () => {};
    const reportedAll = new Promise<void>((resolve) => {
      reported = resolve;
    });
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      async run(_payload, ctx) {
        ctx.progress({ step: "fetching_page" });
        ctx.progress({ step: "extracting_text" });
        ctx.progress({ done: 1, total: 2 });
        reported();
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      },
    });

    runner.enqueue({ type: "work", payload: { n: 1 } });
    const done = runner.runDue();
    await reportedAll;
    expect(store.jobs.findById("job-1")?.progress).toEqual({ step: "fetching_page" });

    advance(1000);
    vi.advanceTimersByTime(1000);
    expect(store.jobs.findById("job-1")?.progress).toEqual({
      step: "extracting_text",
      done: 1,
      total: 2,
    });

    release();
    await done;
    expect(store.jobs.findById("job-1")?.progress).toBeUndefined();
  });

  it("deletes failed and cancelled jobs 30 days after they finished, done ones after 7", async () => {
    const { runner, store, advance } = setUp();
    const day = 24 * 60 * 60 * 1000;
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      async run({ n }) {
        if (n === 1) throw new ValidationError("bad", "Bad");
      },
    });
    runner.enqueue({ type: "work", payload: { n: 1 } });
    runner.enqueue({ type: "work", payload: { n: 2 } });
    await runner.runDue();
    runner.enqueue({ type: "work", payload: { n: 3 }, runAt: new Date("2027-01-01") });
    store.jobs.cancel("job-3", new Date("2026-01-01T00:00:00.000Z"));

    advance(8 * day);
    runner.cleanup();
    expect(store.jobs.findById("job-2")).toBeUndefined();
    expect(store.jobs.findById("job-1")?.status).toBe("failed");

    advance(22 * day + 1);
    runner.cleanup();
    expect(store.jobs.findById("job-1")).toBeUndefined();
    expect(store.jobs.findById("job-3")).toBeUndefined();
  });

  it("replaces an earlier failure with the same dedupe key in the failed list", async () => {
    const { runner, store, registerFailing } = setUp();
    registerFailing(() => new ValidationError("bad", "Bad"));
    runner.enqueue({ type: "work", payload: { n: 1 }, dedupeKey: "work:1" });
    await runner.runDue();

    runner.enqueue({ type: "work", payload: { n: 1 }, dedupeKey: "work:1" });

    expect(store.jobs.findById("job-1")?.dismissedAt).toBeDefined();
  });

  it("runs a type's hook with the parsed payload", () => {
    const { runner, store } = setUp();
    const seen: number[] = [];
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      run: async () => {},
      hooks: { onDismiss: ({ n }) => seen.push(n) },
    });
    runner.enqueue({ type: "work", payload: { n: 4 } });
    const job = store.jobs.findById("job-1");
    if (!job) throw new Error("job missing");

    runner.runHook("onDismiss", job, store);
    runner.runHook("onRetry", job, store);

    expect(seen).toEqual([4]);
  });

  it("picks up an enqueued job by itself once started and waits for it on stop", async () => {
    const { runner, store } = setUp();
    let release = () => {};
    const claimed = new Promise<void>((resolveClaimed) => {
      runner.register("work", {
        payload: Payload,
        visibility: "user",
        run: () =>
          new Promise<void>((resolve) => {
            release = resolve;
            resolveClaimed();
          }),
      });
    });
    runner.start();

    runner.enqueue({ type: "work", payload: { n: 1 } });
    await claimed;
    const stopped = runner.stop();
    release();
    await stopped;

    expect(store.jobs.findById("job-1")?.status).toBe("done");
  });
  it("runs higher-priority jobs first and stores the batch", async () => {
    const { runner, store } = setUp({ concurrency: 1 });
    const seen: number[] = [];
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      run: async ({ n }) => {
        seen.push(n);
      },
    });

    runner.enqueue({ type: "work", payload: { n: 1 }, priority: -1, batchId: "import-1" });
    runner.enqueue({ type: "work", payload: { n: 2 } });
    await runner.runDue();

    expect(seen).toEqual([2, 1]);
    expect(store.jobs.findById("job-1")).toMatchObject({ batchId: "import-1", priority: -1 });
  });

  it("never gives the last free worker to a low-priority job", async () => {
    const { runner, store } = setUp({ concurrency: 2 });
    const releases: (() => void)[] = [];
    const started: number[] = [];
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      run: ({ n }) =>
        new Promise<void>((resolve) => {
          started.push(n);
          releases.push(resolve);
        }),
    });
    for (const n of [1, 2, 3]) runner.enqueue({ type: "work", payload: { n }, priority: -1 });

    const done = runner.runDue();
    await new Promise((resolve) => setImmediate(resolve));
    expect(started).toEqual([1]);

    runner.enqueue({ type: "work", payload: { n: 4 } });
    await new Promise((resolve) => setImmediate(resolve));
    releases.shift()?.();
    await new Promise((resolve) => setImmediate(resolve));
    expect(started).toEqual([1, 4, 2]);

    let finished = false;
    void done.then(() => {
      finished = true;
    });
    while (!finished) {
      for (const release of releases.splice(0)) release();
      await new Promise((resolve) => setImmediate(resolve));
    }
    expect(started).toEqual([1, 4, 2, 3]);
    expect(store.jobs.findById("job-3")?.status).toBe("done");
  });

  it("aborts a running cancellable job when its cancellation is requested", async () => {
    const { runner, store } = setUp({ pollIntervalMs: 5 });
    let claimed = () => {};
    const isClaimed = new Promise<void>((resolve) => {
      claimed = resolve;
    });
    let attempts = 0;
    runner.register("work", {
      payload: Payload,
      visibility: "user",
      cancellable: true,
      run: (_payload, ctx) =>
        new Promise<void>((_resolve, reject) => {
          attempts++;
          claimed();
          ctx.signal.addEventListener("abort", () => reject(ctx.signal.reason));
        }),
    });
    runner.start();

    runner.enqueue({ type: "work", payload: { n: 1 } });
    await isClaimed;
    expect(store.jobs.requestCancel("job-1", new Date())).toBe(true);
    await vi.waitFor(() => expect(store.jobs.findById("job-1")?.status).toBe("cancelled"));

    expect(attempts).toBe(1);
    expect(runner.isCancellable("work")).toBe(true);
  });

  it("only asks running jobs to cancel", () => {
    const { runner, store } = setUp();
    runner.enqueue({ type: "work", payload: { n: 1 } });

    expect(store.jobs.requestCancel("job-1", new Date())).toBe(false);
    expect(runner.isCancellable("work")).toBe(false);
  });

  it("cancels, instead of requeueing, a job left running with a cancel request", () => {
    const { runner, store } = setUp();
    runner.enqueue({ type: "work", payload: { n: 1 } });
    runner.enqueue({ type: "work", payload: { n: 2 } });
    const at = new Date("2026-01-01T00:00:00.000Z");
    store.jobs.claimNext(["work"], at);
    store.jobs.claimNext(["work"], at);
    store.jobs.requestCancel("job-1", at);

    runner.recover();

    expect(store.jobs.findById("job-1")?.status).toBe("cancelled");
    expect(store.jobs.findById("job-2")?.status).toBe("queued");
  });

  it("fails, instead of requeueing, a job left running on its last attempt", () => {
    const { db, runner, stores, store, failures } = setUp();
    const userId = insertTestUser(db);
    runner.registerForUser(
      "work",
      () => ({
        payload: Payload,
        visibility: "user",
        run: async () => {},
        onFailed: (_payload, failure, repos) => {
          failures.push(failure);
          repos.settings.set("failed", true, new Date(0));
        },
      }),
      { visibility: "user" },
    );
    runner.enqueueFor(userId)({ type: "work", payload: { n: 1 }, maxAttempts: 1 });
    runner.enqueueFor(userId)({ type: "work", payload: { n: 2 }, maxAttempts: 2 });
    const at = new Date("2026-01-01T00:00:00.000Z");
    store.jobs.claimNext(["work"], at);
    store.jobs.claimNext(["work"], at);

    runner.recover();

    expect(store.jobs.findById("job-1")).toMatchObject({
      status: "failed",
      error: { code: "job_interrupted" },
    });
    expect(store.jobs.findById("job-2")?.status).toBe("queued");
    expect(failures.map((f) => f.code)).toEqual(["job_interrupted"]);
    expect(stores.forUser(userId).settings.get("failed")).toBe(true);
  });

  it("undoes only onFailed's own writes when it throws, and still fails the job", async () => {
    const { db, runner, stores, store } = setUp();
    const userId = insertTestUser(db);
    runner.registerForUser(
      "work",
      () => ({
        payload: Payload,
        visibility: "user",
        run: async () => {
          throw new ValidationError("bad", "Bad");
        },
        onFailed: (_payload, _failure, repos) => {
          repos.settings.set("half-written", true, new Date(0));
          throw new Error("hook broke");
        },
        next: () => ({ type: "work", payload: { n: 2 }, runAt: new Date("2027-01-01") }),
      }),
      { visibility: "user" },
    );
    runner.enqueueFor(userId)({ type: "work", payload: { n: 1 } });

    await runner.runDue();

    expect(store.jobs.findById("job-1")?.status).toBe("failed");
    expect(stores.forUser(userId).settings.get("half-written")).toBeUndefined();
    expect(store.jobs.findById("job-2")?.status).toBe("queued");
  });

  it("runs a library's job with the handler built for its user, and keeps its next job there", async () => {
    const { db, runner, stores, store } = setUp();
    const ana = insertTestUser(db, "ana@example.com");
    const bo = insertTestUser(db, "bo@example.com");
    const ran: string[] = [];
    runner.registerForUser(
      "work",
      (userId) => ({
        payload: Payload,
        visibility: "user",
        run: async ({ n }) => {
          ran.push(`${userId}:${n}`);
        },
        next: ({ n }) =>
          n === 1 ? { type: "work", payload: { n: 2 }, runAt: new Date("2027-01-01") } : undefined,
      }),
      { visibility: "user" },
    );
    runner.enqueueFor(ana)({ type: "work", payload: { n: 1 } });
    runner.enqueueFor(bo)({ type: "work", payload: { n: 3 } });

    await runner.runDue();

    expect(ran.sort()).toEqual([`${ana}:1`, `${bo}:3`]);
    expect(store.jobs.findById("job-3")).toMatchObject({ userId: ana, status: "queued" });
    expect(stores.forUser(bo).jobs.findById("job-3")).toBeUndefined();
  });

  it("fails a library's job that names no user instead of running it", async () => {
    const { runner, store } = setUp();
    const make = vi.fn();
    runner.registerForUser("work", make, { visibility: "user" });
    runner.enqueue({ type: "work", payload: { n: 1 } });

    await runner.runDue();

    expect(make).not.toHaveBeenCalled();
    expect(store.jobs.findById("job-1")).toMatchObject({
      status: "failed",
      error: { code: "job_without_owner" },
    });
  });

  it("leaves a job that is no longer running as it is", () => {
    const { store, runner } = setUp();
    runner.enqueue({ type: "work", payload: { n: 1 } });
    const at = new Date("2026-01-01T00:00:00.000Z");

    expect(store.jobs.complete("job-1", at)).toBe(false);
    expect(store.jobs.fail("job-1", { code: "x", message: "x" }, at)).toBe(false);
    expect(store.jobs.findById("job-1")?.status).toBe("queued");
  });
});

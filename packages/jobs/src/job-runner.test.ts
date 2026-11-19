import { createStore } from "@hako/db";
import { createTestDb } from "@hako/db/testing";
import { ExternalError, ValidationError } from "@hako/errors";
import { pino } from "pino";
import { describe, expect, it, onTestFinished } from "vitest";
import { z } from "zod";
import { createJobRunner } from "./job-runner.js";
import type { JobFailure } from "./models/job-failure.js";

const Payload = z.object({ n: z.number() });

function setUp(options: { concurrency?: number } = {}) {
  const { db } = createTestDb();
  const store = createStore(db);
  let time = Date.parse("2026-01-01T00:00:00.000Z");
  let seq = 0;
  const runner = createJobRunner({
    jobs: store.jobs,
    log: pino({ level: "silent" }),
    now: () => new Date(time),
    newId: () => `job-${++seq}`,
    backoffMs: (attempt) => 1000 * attempt,
    ...options,
  });
  onTestFinished(() => runner.stop());
  const failures: JobFailure[] = [];
  return {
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
      lastError: "unexpected_error: database is locked",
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

  it("picks up an enqueued job by itself once started and waits for it on stop", async () => {
    const { runner, store } = setUp();
    let release = () => {};
    const claimed = new Promise<void>((resolveClaimed) => {
      runner.register("work", {
        payload: Payload,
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
});

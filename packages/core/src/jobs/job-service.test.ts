import { ExternalError } from "@hako/errors";
import type { ExtractedArticle } from "@hako/extractors";
import { createJobRunner } from "@hako/jobs";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { enqueuePendingFetches } from "../ingestion/enqueue-pending-fetches.js";
import { createFetchItemHandler } from "../ingestion/fetch-item-handler.js";
import { fetchItemJobType } from "../ingestion/fetch-item-job.js";
import { createItemService } from "../items/item-service.js";
import { createIndexItemHandler } from "../search/index-item-handler.js";
import { indexItemJob, indexItemJobType } from "../search/index-item-job.js";
import { createTestRuntime, keyActor, pageItemFetcher, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createJobService } from "./job-service.js";

const article: ExtractedArticle = { title: "Fetched", contentMd: "Short", wordCount: 1 };

function setUp() {
  const runtime = createTestRuntime();
  const { store } = runtime;
  const runner = createJobRunner({
    stores: runtime.stores,
    log: pino({ level: "silent" }),
    now: runtime.now,
    newId: runtime.newId,
    concurrency: 1,
  });
  const blocked = new Set<string>();
  runner.register(
    fetchItemJobType,
    createFetchItemHandler({
      store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(
        async (url) => {
          if (blocked.has(url)) {
            throw new ExternalError(
              "fetch_http_4xx",
              "Refused",
              { httpStatus: 403 },
              { retryable: false, publicFields: ["httpStatus"] },
            );
          }
          return { url, html: "" };
        },
        async () => article,
      ),
    }),
  );
  runner.register(indexItemJobType, createIndexItemHandler({ store }));
  const deps = { ...runtime, enqueue: runner.enqueueFor(runtime.userId) };
  const items = createItemService(deps);
  const jobs = createJobService({ ...deps, catalog: runner });

  function save(url: string) {
    return items.create(user, { url }).item;
  }

  async function failedFetch(url = "https://medium.com/a") {
    blocked.add(url);
    const item = save(url);
    await runner.runDue();
    const [job] = jobs.list({ status: "failed" }).jobs.filter((j) => j.target.id === item.id);
    if (!job) throw new Error("no failed job");
    return { item, job };
  }

  return { ...runtime, runner, items, jobs, blocked, save, failedFetch };
}

describe("jobService.list and get", () => {
  it("never lists or returns internal jobs", async () => {
    const { jobs, save, runner, store, userId } = setUp();
    const item = save("https://example.com/a");
    runner.enqueueFor(userId)(indexItemJob(item.id));
    const internal = store.jobs.findActiveByDedupeKey(`${indexItemJobType}:${item.id}`);

    const active = jobs.list({ status: "active" }).jobs;

    expect(active.map((j) => j.type)).toEqual([fetchItemJobType]);
    expect(internal).toBeDefined();
    expect(() => jobs.get(internal?.id ?? "")).toThrow(NotFoundError);
  });

  it("filters by item", async () => {
    const { jobs, save } = setUp();
    const a = save("https://example.com/a");
    save("https://example.com/b");

    expect(jobs.list({ status: "active", itemId: a.id }).jobs.map((j) => j.target.id)).toEqual([
      a.id,
    ]);
  });

  it("counts only user jobs in the summary and reports the workers", async () => {
    const { jobs, save, runner, userId } = setUp();
    const item = save("https://example.com/a");
    runner.enqueueFor(userId)(indexItemJob(item.id));

    expect(jobs.summary()).toEqual({
      running: 0,
      queued: 1,
      retrying: 0,
      failed: 0,
      byType: { fetch_item: { active: 1, failed: 0 } },
      workers: 1,
      batches: [],
    });
  });
});

describe("jobService.retry", () => {
  it("puts a failed job back in the queue, sets the item pending and logs a refetch", async () => {
    const { jobs, items, store, failedFetch, advance, now } = setUp();
    const { item, job } = await failedFetch();
    expect(items.get(item.id).fetchStatus).toBe("failed");
    advance();

    const retried = jobs.retry(user, job.id);

    expect(retried).toMatchObject({ id: job.id, state: "queued", attempts: 0, runAt: now() });
    expect(retried.error).toBeUndefined();
    expect(items.get(item.id)).toMatchObject({ fetchStatus: "pending" });
    expect(items.get(item.id).fetchError).toBeUndefined();
    expect(store.activity.list().at(-1)).toMatchObject({
      action: "item.refetch_requested",
      targetId: item.id,
    });
  });

  it("does nothing when another active job already does the same work", async () => {
    const { jobs, items, store, failedFetch } = setUp();
    const { item, job } = await failedFetch();
    const refetched = items.refetch(user, item.id);
    const activity = store.activity.list().length;

    const result = jobs.retry(user, job.id);

    expect(result.id).not.toBe(job.id);
    expect(result).toMatchObject({ state: "queued", target: { id: refetched.id } });
    expect(store.jobs.findById(job.id)?.status).toBe("failed");
    expect(store.activity.list()).toHaveLength(activity);
  });

  it("refuses a job that has not failed", () => {
    const { jobs, save } = setUp();
    save("https://example.com/a");
    const [job] = jobs.list({ status: "active" }).jobs;

    expect(() => jobs.retry(user, job?.id ?? "")).toThrow(ConflictError);
  });

  it("needs the reorganize level", async () => {
    const { jobs, failedFetch } = setUp();
    const { job } = await failedFetch();

    expect(() => jobs.retry(keyActor("add"), job.id)).toThrow(ForbiddenError);
  });
});

describe("jobService.retryFailed", () => {
  it("retries every failed job that is not dismissed, optionally of one type", async () => {
    const { jobs, failedFetch } = setUp();
    await failedFetch("https://medium.com/a");
    await failedFetch("https://medium.com/b");
    const { job: dismissed } = await failedFetch("https://medium.com/c");
    jobs.dismiss(user, dismissed.id);

    expect(jobs.retryFailed(user, { type: "import" })).toEqual({ retried: 0 });
    expect(jobs.retryFailed(user, { type: fetchItemJobType })).toEqual({ retried: 2 });
    expect(jobs.get(dismissed.id).state).toBe("failed");
    expect(jobs.summary()).toMatchObject({ queued: 2, failed: 0 });
  });
});

describe("jobService.retryFailed with trashed items", () => {
  it("leaves out failed jobs of trashed items, which are hidden", async () => {
    const runtime = setUp();
    const { jobs, failedFetch } = runtime;
    const { item } = await failedFetch("https://medium.com/trashed");
    await failedFetch("https://medium.com/live");
    createTrashService(runtime).trashOne(user, item.id);

    expect(jobs.retryFailed(user)).toEqual({ retried: 1 });
  });
});

describe("jobService.cancel", () => {
  it("cancels a queued fetch and keeps the item as a link", () => {
    const { jobs, items, save, store } = setUp();
    const item = save("https://example.com/a");
    const [job] = jobs.list({ status: "active" }).jobs;

    const cancelled = jobs.cancel(user, job?.id ?? "");

    expect(cancelled).toMatchObject({ state: "cancelled" });
    expect(items.get(item.id).fetchStatus).toBe("skipped");
    expect(store.activity.list().at(-1)?.action).toBe("job.cancelled");
  });

  it("refuses a running job with job_running", () => {
    const { jobs, save, store, now } = setUp();
    save("https://example.com/a");
    const claimed = store.jobs.claimNext([fetchItemJobType], now());

    expect(() => jobs.cancel(user, claimed?.id ?? "")).toThrow(
      expect.objectContaining({ code: "job_running" }),
    );
  });
  it("asks a running job of a cancellable type to stop and records it", () => {
    const { jobs, runner, store, now, userId } = setUp();
    runner.register("long_work", {
      payload: z.object({}),
      visibility: "user",
      cancellable: true,
      run: async () => {},
    });
    runner.enqueueFor(userId)({
      type: "long_work",
      payload: {},
      target: { kind: "import", id: "imp-1" },
    });
    const claimed = store.jobs.claimNext(["long_work"], now());

    const job = jobs.cancel(user, claimed?.id ?? "");

    expect(job.status).toBe("running");
    expect(store.jobs.findById(job.id)?.cancelRequestedAt).toEqual(now());
    expect(store.activity.list().at(-1)?.action).toBe("job.cancelled");
  });
});

describe("jobService batches", () => {
  it("lists and retries the failed jobs of one batch only", async () => {
    const { jobs, runner, userId } = setUp();
    runner.register("batch_work", {
      payload: z.object({}),
      visibility: "user",
      run: async () => {
        throw new ConflictError("nope", "Nope");
      },
    });
    runner.enqueueFor(userId)({ type: "batch_work", payload: {}, batchId: "imp-1" });
    runner.enqueueFor(userId)({ type: "batch_work", payload: {}, batchId: "imp-2" });
    await runner.runDue();

    const failed = jobs.list({ status: "failed", batchId: "imp-1" }).jobs;
    expect(failed.map((j) => j.batchId)).toEqual(["imp-1"]);
    expect(jobs.retryFailed(user, { batchId: "imp-1" })).toEqual({ retried: 1 });
    expect(jobs.list({ status: "failed", batchId: "imp-2" }).jobs).toHaveLength(1);
    expect(jobs.list({ status: "failed" }).jobs.map((j) => j.batchId)).toEqual(["imp-2"]);
  });
});

describe("jobService.dismiss", () => {
  it("hides the failure and keeps the item as a link that startup recovery leaves alone", async () => {
    const { jobs, items, store, failedFetch, enqueued } = setUp();
    const { item, job } = await failedFetch();

    jobs.dismiss(user, job.id);

    expect(items.get(item.id).fetchStatus).toBe("skipped");
    expect(jobs.list({ status: "failed" }).jobs).toEqual([]);
    expect(jobs.summary().failed).toBe(0);
    expect(store.activity.list().at(-1)?.action).toBe("job.dismissed");
    const enqueue = (request: (typeof enqueued)[number]) => {
      enqueued.push(request);
      return true;
    };
    expect(enqueuePendingFetches({ store, enqueue })).toBe(0);
  });

  it("refuses a job that has not failed", () => {
    const { jobs, save } = setUp();
    save("https://example.com/a");
    const [job] = jobs.list({ status: "active" }).jobs;

    expect(() => jobs.dismiss(user, job?.id ?? "")).toThrow(ConflictError);
  });
});

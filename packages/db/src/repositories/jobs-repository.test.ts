import { describe, expect, it } from "vitest";
import type { JobCursor } from "../models/job-cursor.js";
import type { JobListQuery } from "../models/job-list-query.js";
import type { NewJob } from "../models/new-job.js";
import { createTestDb } from "../testing/index.js";
import { createStore } from "./create-store.js";
import { createJobsRepository } from "./jobs-repository.js";

const t0 = new Date("2026-01-01T00:00:00.000Z");
const later = (ms: number) => new Date(t0.getTime() + ms);

function setUp() {
  const { db } = createTestDb();
  return createJobsRepository(db);
}

function job(id: string, overrides: Partial<NewJob> = {}): NewJob {
  return {
    id,
    type: "fetch_item",
    payload: { itemId: id },
    maxAttempts: 3,
    runAt: t0,
    createdAt: t0,
    ...overrides,
  };
}

describe("jobsRepository", () => {
  it("ignores a second active job with the same dedupe key but allows one after it finished", () => {
    const jobs = setUp();
    expect(jobs.insert(job("a", { dedupeKey: "k" }))).toBe(true);
    expect(jobs.insert(job("b", { dedupeKey: "k" }))).toBe(false);

    jobs.claimNext(["fetch_item"], t0);
    expect(jobs.insert(job("c", { dedupeKey: "k" }))).toBe(false);

    jobs.complete("a", t0);
    expect(jobs.insert(job("d", { dedupeKey: "k" }))).toBe(true);
  });

  it("claims the oldest due job of a known type once and counts the attempt", () => {
    const jobs = setUp();
    jobs.insert(job("future", { runAt: later(60_000) }));
    jobs.insert(job("other", { type: "unknown" }));
    jobs.insert(job("due"));

    const claimed = jobs.claimNext(["fetch_item"], t0);

    expect(claimed).toMatchObject({ id: "due", status: "running", attempts: 1, lockedAt: t0 });
    expect(jobs.claimNext(["fetch_item"], t0)).toBeUndefined();
    expect(jobs.claimNext(["fetch_item"], later(60_000))?.id).toBe("future");
  });

  it("requeues running jobs and deletes old done ones", () => {
    const jobs = setUp();
    jobs.insert(job("a"));
    jobs.insert(job("b"));
    jobs.claimNext(["fetch_item"], t0);
    jobs.claimNext(["fetch_item"], t0);
    jobs.complete("b", t0);

    expect(jobs.requeueRunning(later(1))).toBe(1);
    expect(jobs.findById("a")).toMatchObject({ status: "queued", attempts: 1 });
    expect(jobs.deleteDoneBefore(later(1))).toBe(1);
    expect(jobs.findById("b")).toBeUndefined();
  });
});

const failure = { code: "fetch_timeout", message: "Timed out", details: { timeoutMs: 30_000 } };

describe("jobsRepository views", () => {
  it("stores the target and derives `retrying` for a queued job that already failed", () => {
    const jobs = setUp();
    jobs.insert(job("a", { target: { kind: "item", id: "item-1" } }));
    jobs.claimNext(["fetch_item"], t0);
    jobs.retry("a", later(20_000), failure, t0);

    expect(jobs.findView("a", t0)).toMatchObject({
      target: { kind: "item", id: "item-1" },
      status: "queued",
      state: "retrying",
      error: { code: "fetch_timeout", details: { timeoutMs: 30_000 } },
      lastError: "fetch_timeout: Timed out",
    });
  });

  it("keeps a queued job that never failed as `queued`, also after a restart", () => {
    const jobs = setUp();
    jobs.insert(job("a"));
    jobs.claimNext(["fetch_item"], t0);
    jobs.requeueRunning(t0);

    expect(jobs.findView("a", t0)?.state).toBe("queued");
  });

  it("numbers due queued jobs of every type in the order the runner claims them", () => {
    const jobs = setUp();
    jobs.insert(job("c", { createdAt: later(2) }));
    jobs.insert(job("internal", { type: "index_item", createdAt: later(1) }));
    jobs.insert(job("a"));
    jobs.insert(job("later", { runAt: later(60_000) }));

    const page = jobs.list({ types: ["fetch_item"], group: "active", limit: 10, now: t0 });

    expect(page.jobs.map((j) => [j.id, j.queuePosition])).toEqual([
      ["a", 1],
      ["c", 3],
      ["later", undefined],
    ]);
  });

  it("lists running jobs first, then the queue", () => {
    const jobs = setUp();
    jobs.insert(job("a"));
    jobs.insert(job("b", { createdAt: later(1) }));
    jobs.claimNext(["fetch_item"], t0);

    const ids = jobs
      .list({ types: ["fetch_item"], group: "active", limit: 10, now: t0 })
      .jobs.map((j) => [j.id, j.state]);

    expect(ids).toEqual([
      ["a", "running"],
      ["b", "queued"],
    ]);
  });

  it("pages through finished jobs, newest first, with a cursor", () => {
    const jobs = setUp();
    for (const [i, id] of ["a", "b", "c", "d", "e"].entries()) {
      jobs.insert(job(id));
      jobs.claimNext(["fetch_item"], t0);
      jobs.complete(id, later(i * 1000));
    }

    const seen: string[] = [];
    let cursor: JobCursor | undefined;
    do {
      const page = jobs.list({
        types: ["fetch_item"],
        group: "done",
        limit: 2,
        now: t0,
        ...(cursor && { cursor }),
      });
      seen.push(...page.jobs.map((j) => j.id));
      cursor = page.nextCursor;
    } while (cursor);

    expect(seen).toEqual(["e", "d", "c", "b", "a"]);
  });

  it("pages through the active queue with a cursor", () => {
    const jobs = setUp();
    for (const [i, id] of ["a", "b", "c"].entries()) jobs.insert(job(id, { createdAt: later(i) }));
    jobs.claimNext(["fetch_item"], t0);

    const first = jobs.list({ types: ["fetch_item"], group: "active", limit: 2, now: t0 });
    const second = jobs.list({
      types: ["fetch_item"],
      group: "active",
      limit: 2,
      now: t0,
      ...(first.nextCursor && { cursor: first.nextCursor }),
    });

    expect([...first.jobs, ...second.jobs].map((j) => j.id)).toEqual(["a", "b", "c"]);
    expect(second.nextCursor).toBeUndefined();
  });

  it("leaves dismissed failures out of the failed list and filters by type and target", () => {
    const jobs = setUp();
    jobs.insert(job("a", { target: { kind: "item", id: "i1" } }));
    jobs.insert(job("b", { target: { kind: "item", id: "i2" }, createdAt: later(1) }));
    jobs.insert(job("c", { type: "import" }));
    for (const id of ["a", "b"]) {
      jobs.claimNext(["fetch_item"], t0);
      jobs.fail(id, failure, t0);
    }
    jobs.claimNext(["import"], t0);
    jobs.fail("c", failure, t0);
    jobs.dismiss("b", t0);

    const failed = (query: Partial<JobListQuery>) =>
      jobs
        .list({ types: ["fetch_item", "import"], group: "failed", limit: 10, now: t0, ...query })
        .jobs.map((j) => j.id)
        .sort();

    expect(failed({})).toEqual(["a", "c"]);
    expect(failed({ type: "import" })).toEqual(["c"]);
    expect(failed({ target: { kind: "item", id: "i1" } })).toEqual(["a"]);
  });

  it("joins the title and URL of an item target", () => {
    const { db } = createTestDb();
    const store = createStore(db);
    store.items.insert({
      id: "i1",
      url: "https://example.com/a",
      urlNormalized: "https://example.com/a",
      title: "A page",
      titleSource: "default",
      type: "link",
      status: "inbox",
      createdBy: "user",
      fetchStatus: "pending",
      createdAt: t0,
      updatedAt: t0,
    });
    store.jobs.insert(job("a", { target: { kind: "item", id: "i1" } }));
    store.jobs.insert(job("b", { target: { kind: "item", id: "purged" } }));

    expect(store.jobs.findView("a", t0)).toMatchObject({
      targetTitle: "A page",
      targetUrl: "https://example.com/a",
    });
    expect(store.jobs.findView("b", t0)?.targetTitle).toBeUndefined();
  });
});

describe("jobsRepository.counts", () => {
  it("counts running, queued, retrying and undismissed failures of the given types only", () => {
    const jobs = setUp();
    for (const [i, id] of ["run", "retry", "fail", "gone"].entries()) {
      jobs.insert(job(id, { createdAt: later(i) }));
    }
    jobs.insert(job("queued", { createdAt: later(10) }));
    jobs.insert(job("internal", { type: "index_item" }));
    jobs.claimNext(["fetch_item"], t0);
    jobs.claimNext(["fetch_item"], t0);
    jobs.retry("retry", later(5000), failure, t0);
    jobs.claimNext(["fetch_item"], t0);
    jobs.fail("fail", failure, t0);
    jobs.claimNext(["fetch_item"], t0);
    jobs.fail("gone", failure, t0);
    jobs.dismiss("gone", t0);

    expect(jobs.counts(["fetch_item"])).toEqual({
      running: 1,
      queued: 1,
      retrying: 1,
      failed: 1,
      byType: { fetch_item: { active: 3, failed: 1 } },
    });
  });
});

describe("jobsRepository actions", () => {
  it("requeues a failed job as new and refuses one that is not failed or cancelled", () => {
    const jobs = setUp();
    jobs.insert(job("a"));
    jobs.claimNext(["fetch_item"], t0);
    expect(jobs.requeue("a", later(1))).toBe(false);
    jobs.fail("a", failure, t0);

    expect(jobs.requeue("a", later(1))).toBe(true);
    const requeued = jobs.findById("a");
    expect(requeued).toMatchObject({ status: "queued", attempts: 0, runAt: later(1) });
    expect(requeued?.error).toBeUndefined();
    expect(requeued?.finishedAt).toBeUndefined();
  });

  it("cancels only queued jobs and dismisses only failed ones", () => {
    const jobs = setUp();
    jobs.insert(job("a"));
    jobs.insert(job("b", { createdAt: later(1) }));
    jobs.claimNext(["fetch_item"], t0);

    expect(jobs.cancel("a", t0)).toBe(false);
    expect(jobs.cancel("b", t0)).toBe(true);
    expect(jobs.findById("b")).toMatchObject({ status: "cancelled", finishedAt: t0 });
    expect(jobs.dismiss("b", t0)).toBe(false);
  });

  it("records progress on a running job and clears it when the job finishes", () => {
    const jobs = setUp();
    jobs.insert(job("a"));
    jobs.claimNext(["fetch_item"], t0);
    jobs.setProgress("a", { step: "extracting_text", done: 1, total: 2 });
    expect(jobs.findById("a")?.progress).toEqual({ step: "extracting_text", done: 1, total: 2 });

    jobs.complete("a", later(1));

    expect(jobs.findById("a")).toMatchObject({ startedAt: t0, finishedAt: later(1) });
    expect(jobs.findById("a")?.progress).toBeUndefined();
  });

  it("deletes failed and cancelled jobs finished before the cutoff", () => {
    const jobs = setUp();
    jobs.insert(job("old"));
    jobs.insert(job("new", { createdAt: later(1) }));
    jobs.insert(job("x", { createdAt: later(2) }));
    jobs.claimNext(["fetch_item"], t0);
    jobs.fail("old", failure, t0);
    jobs.cancel("new", later(10));
    jobs.cancel("x", t0);

    expect(jobs.deleteFailedOrCancelledBefore(later(5))).toBe(2);
    expect(jobs.findById("new")?.status).toBe("cancelled");
  });
});

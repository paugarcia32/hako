import { describe, expect, it } from "vitest";
import type { NewJob } from "../models/new-job.js";
import { createTestDb } from "../testing/index.js";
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

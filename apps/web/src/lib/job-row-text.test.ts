import type { Job, JobBatch } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  batchProgress,
  batchStatusLine,
  batchTitle,
  downloadableExportId,
  formatElapsed,
  jobStatusLine,
  jobTitle,
} from "./job-row-text.js";

const now = new Date("2026-11-20T10:00:00.000Z");

function job(overrides: Partial<Job>): Job {
  return {
    id: "j1",
    type: "fetch_item",
    target: { kind: "item", id: "i1", url: "https://brandur.org/postgres-queues" },
    status: "queued",
    attempts: 0,
    maxAttempts: 3,
    createdAt: now.toISOString(),
    ...overrides,
  };
}

describe("jobStatusLine", () => {
  it.each([
    [job({ status: "queued", queuePosition: 1 }), 2, "Queued · starts after the current 2"],
    [job({ status: "queued", queuePosition: 5 }), 2, "Queued · 4 ahead"],
    [job({ status: "queued", queuePosition: 2 }), 2, "Queued · 1 ahead"],
    [job({ status: "queued", queuePosition: 1 }), 0, "Queued"],
    [job({ status: "running", progress: { step: "extracting_text" } }), 1, "Extracting text"],
    [
      job({
        status: "retrying",
        attempts: 1,
        nextRunAt: "2026-11-20T10:00:20.000Z",
        error: { code: "fetch_timeout", details: { timeoutMs: 30_000 } },
      }),
      1,
      "Retrying (2 of 3) · next try in 20 s",
    ],
    [
      job({
        status: "retrying",
        attempts: 1,
        nextRunAt: now.toISOString(),
        error: { code: "fetch_timeout", details: { timeoutMs: 30_000 } },
      }),
      1,
      "Retrying (2 of 3) · timed out after 30 s",
    ],
    [
      job({
        status: "retrying",
        attempts: 1,
        error: { code: "fetch_dns", details: { host: "wiki.home.lan" } },
      }),
      1,
      "Retrying (2 of 3) · DNS lookup failed for wiki.home.lan",
    ],
  ])("describes %o", (row, running, line) => {
    expect(jobStatusLine(row, running, now)).toBe(line);
  });
});

describe("formatElapsed", () => {
  it.each([
    [12_000, "12s"],
    [4 * 60_000, "4m"],
    [5 * 3_600_000, "5h"],
    [62 * 3_600_000, "2d"],
  ])("formats %i ms as %s", (ms, text) => {
    expect(formatElapsed(ms)).toBe(text);
  });
});

describe("jobTitle", () => {
  it("shows the URL in mono until the work is done, then the item title", () => {
    const target = { kind: "item" as const, url: "https://a.example/x", title: "A page" };

    expect(jobTitle(job({ target }))).toEqual({ title: "https://a.example/x", mono: true });
    expect(jobTitle(job({ target, status: "done" }))).toEqual({ title: "A page", mono: false });
  });
});

describe("batch rows", () => {
  const batch: JobBatch = {
    id: "i1",
    kind: "import",
    title: "bookmarks.html",
    total: 4500,
    active: 4000,
    done: 320,
    failed: 12,
  };

  it("names the import and counts done, total and failures", () => {
    expect(batchTitle(batch)).toBe("Fetching imported pages · bookmarks.html");
    expect(batchStatusLine(batch)).toBe("320 / 4500 · 12 failed");
    expect(batchStatusLine({ ...batch, failed: 0 })).toBe("320 / 4500");
  });

  it("has a progress between 0 and 1", () => {
    expect(batchProgress({ ...batch, done: 450, total: 900 })).toBe(0.5);
    expect(batchProgress({ ...batch, total: 0 })).toBeUndefined();
  });
});

describe("downloadableExportId", () => {
  const exportJob = (overrides: Partial<Job>) =>
    job({
      type: "run_export",
      target: { kind: "export", id: "e1", title: "hako.html" },
      ...overrides,
    });

  it("is the export id once the job is done", () => {
    expect(downloadableExportId(exportJob({ status: "done" }))).toBe("e1");
  });

  it("is missing while running and for other jobs", () => {
    expect(downloadableExportId(exportJob({ status: "running" }))).toBeUndefined();
    expect(downloadableExportId(job({ status: "done" }))).toBeUndefined();
  });

  it("titles a done export row with its filename", () => {
    expect(jobTitle(exportJob({ status: "done" })).title).toBe("hako.html");
  });
});

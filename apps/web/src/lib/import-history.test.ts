import type { ImportDetail, ImportSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  failedUrlsText,
  importFailedItemsQuery,
  importFinishedText,
  importHistory,
  importItemsQuery,
  importStartedText,
  importStats,
  importSteps,
  isImportActive,
  waitingImport,
} from "./import-history.js";

const results = {
  pending: 0,
  created: 1190,
  merged: 0,
  skipped: 37,
  restored: 14,
  invalid: 0,
  failed: 0,
};
const counts = { total: 1241, new: 1204, existing: 37, trashed: 0, invalid: 0, duplicateInFile: 0 };

const options = {
  duplicates: "skip",
  folders: "projects",
  defaultStatus: "inbox",
  fetch: true,
} as const;

function summary(overrides: Partial<ImportSummary>): ImportSummary {
  return {
    id: "i1",
    filename: "bookmarks.html",
    format: "netscape",
    status: "done",
    createdAt: "2026-11-18T14:00:00.000Z",
    ...overrides,
  };
}

function detail(overrides: Partial<ImportDetail>): ImportDetail {
  return {
    ...summary({ counts, results }),
    folders: [{ name: "Rust", count: 3, children: [] }],
    topTags: [],
    dropped: { favorites: 0, highlights: 0, private: 0 },
    sample: [],
    ...overrides,
  };
}

describe("search queries", () => {
  it("filters the items of an import, and its failed fetches", () => {
    expect(importItemsQuery("i1")).toBe("import:i1");
    expect(importFailedItemsQuery("i1")).toBe("import:i1 is:failed");
  });
});

describe("isImportActive", () => {
  it("is true while importing and while the fetches run", () => {
    expect(isImportActive(summary({ status: "running" }))).toBe(true);
    const fetching = { total: 5, active: 2, done: 3, failed: 0 };
    expect(isImportActive(summary({ fetch: fetching }))).toBe(true);
  });

  it("is false once everything finished or never started", () => {
    expect(isImportActive(summary({ fetch: { total: 5, active: 0, done: 5, failed: 0 } }))).toBe(
      false,
    );
    expect(isImportActive(summary({ status: "ready" }))).toBe(false);
    expect(isImportActive(summary({ status: "failed" }))).toBe(false);
  });
});

describe("importStartedText", () => {
  it("lowers today and yesterday and keeps dates as they are", () => {
    const now = new Date(2026, 10, 18, 16, 0);
    const today = new Date(2026, 10, 18, 14, 2).toISOString();
    const other = new Date(2026, 10, 12, 9, 30).toISOString();
    expect(importStartedText(summary({ startedAt: today }), now)).toMatch(/^started today /);
    expect(importStartedText(summary({ startedAt: other }), now)).toMatch(/^started (?!today)/);
  });
});

describe("importFinishedText", () => {
  it("adds how long the import took", () => {
    const text = importFinishedText(
      summary({ startedAt: "2026-10-03T10:00:00.000Z", finishedAt: "2026-10-03T10:41:00.000Z" }),
    );
    expect(text).toMatch(/2026 · took 41 min$/);
  });

  it("is just the date while the end is unknown", () => {
    expect(importFinishedText(summary({ startedAt: "2026-10-03T10:00:00.000Z" }))).not.toMatch(
      /took/,
    );
  });
});

describe("importStats", () => {
  it("counts the imported items, the skipped duplicates and the fetches", () => {
    const fetch = { total: 1204, active: 0, done: 1193, failed: 11 };
    expect(importStats(summary({ results, fetch }))).toEqual([
      { label: "Imported", value: "1,204", danger: false },
      { label: "Duplicates skipped", value: "37", danger: false },
      { label: "Fetched", value: "1,193", danger: false },
      { label: "Failed to fetch", value: "11", danger: true },
    ]);
  });

  it("shows merged duplicates instead when the import merged them", () => {
    const stats = importStats(summary({ results: { ...results, merged: 5, skipped: 0 } }));
    expect(stats[1]).toEqual({ label: "Duplicates merged", value: "5", danger: false });
  });

  it("shows zeros without results", () => {
    expect(importStats(summary({ status: "failed" })).map((stat) => stat.value)).toEqual([
      "0",
      "0",
      "0",
      "0",
    ]);
  });
});

describe("importSteps", () => {
  it("shows the finished steps and the running fetch", () => {
    const fetch = { total: 1204, active: 556, done: 639, failed: 9 };
    const steps = importSteps(detail({ fetch, options: { ...options, fetch: true } }));
    expect(steps.map((step) => [step.key, step.state])).toEqual([
      ["read", "done"],
      ["add", "done"],
      ["fetch", "active"],
    ]);
    expect(steps[0]?.detail).toBe("1,241 links in 1 folder");
    expect(steps[1]).toMatchObject({ title: "Added 1,204 items", detail: "37 duplicates skipped" });
    expect(steps[2]).toMatchObject({
      detail: "648 of 1,204",
      failedText: "9 failed so far",
    });
    expect(steps[2]?.progress).toBeCloseTo(648 / 1204);
  });

  it("shows the adding progress and a fetch that waits while the import runs", () => {
    const steps = importSteps(
      detail({ status: "running", progress: { done: 300, total: 1204 }, results: undefined }),
    );
    expect(steps[1]).toMatchObject({
      state: "active",
      title: "Adding items",
      detail: "300 of 1,204",
    });
    expect(steps[2]).toMatchObject({ state: "waiting" });
  });

  it("shows how long reading and adding took once they are done", () => {
    const steps = importSteps(
      detail({
        readStartedAt: "2026-11-18T14:00:00.000Z",
        readFinishedAt: "2026-11-18T14:00:02.000Z",
        startedAt: "2026-11-18T14:02:00.000Z",
        finishedAt: "2026-11-18T14:02:06.000Z",
      }),
    );
    expect(steps[0]?.duration).toBe("2s");
    expect(steps[1]?.duration).toBe("6s");
  });

  it("leaves out the fetch step when the import doesn't fetch", () => {
    const steps = importSteps(detail({ options: { ...options, fetch: false } }));
    expect(steps).toHaveLength(2);
  });
});

describe("failedUrlsText", () => {
  it("lists one address per line", () => {
    expect(failedUrlsText(["https://a.test", "https://b.test"])).toBe(
      "https://a.test\nhttps://b.test\n",
    );
  });
});

describe("importHistory and waitingImport", () => {
  const list = [
    summary({ id: "old", status: "done", createdAt: "2026-11-01T10:00:00.000Z" }),
    summary({ id: "ready-old", status: "ready", createdAt: "2026-11-02T10:00:00.000Z" }),
    summary({
      id: "cancelled",
      status: "cancelled",
      createdAt: "2026-11-03T10:00:00.000Z",
      startedAt: "2026-11-03T10:01:00.000Z",
    }),
    summary({ id: "dropped", status: "cancelled", createdAt: "2026-11-03T11:00:00.000Z" }),
    summary({ id: "reading", status: "reading", createdAt: "2026-11-04T10:00:00.000Z" }),
    summary({ id: "running", status: "running", createdAt: "2026-11-05T10:00:00.000Z" }),
  ];

  it("lists the started imports, newest first, without ones cancelled before starting", () => {
    expect(importHistory(list).map((entry) => entry.id)).toEqual(["running", "cancelled", "old"]);
  });

  it("finds the newest import still waiting to start", () => {
    expect(waitingImport(list)?.id).toBe("reading");
    expect(waitingImport([list[0] as ImportSummary])).toBeUndefined();
  });
});

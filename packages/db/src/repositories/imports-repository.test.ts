import { describe, expect, it } from "vitest";
import type { ImportEntryRecord } from "../models/import-entry-record.js";
import { createTestDb } from "../testing/create-test-db.js";
import { createTestStore } from "../testing/create-test-store.js";

const at = new Date("2026-11-21T10:00:00.000Z");

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  store.imports.insert({
    id: "imp-1",
    format: "netscape",
    filename: "bookmarks.html",
    bytes: 100,
    createdBy: "user",
    createdAt: at,
  });
  return store;
}

function entry(position: number, change: Partial<ImportEntryRecord> = {}): ImportEntryRecord {
  return {
    id: `e-${position}`,
    importId: "imp-1",
    position,
    url: `https://example.com/${position}`,
    tags: [],
    folders: [],
    outcome: "pending",
    ...change,
  };
}

function insertItem(store: ReturnType<typeof setUp>, id: string) {
  store.items.insert({
    id,
    url: `https://example.com/${id}`,
    urlNormalized: `https://example.com/${id}`,
    title: id,
    titleSource: "default",
    type: "link",
    status: "inbox",
    createdBy: "user",
    fetchStatus: "pending",
    createdAt: at,
    updatedAt: at,
  });
}

describe("importsRepository", () => {
  it("starts reading and changes status only from the allowed ones", () => {
    const store = setUp();

    expect(store.imports.findById("imp-1")).toMatchObject({ status: "reading", bytes: 100 });
    expect(store.imports.transition("imp-1", ["ready"], { status: "running" }, at)).toBe(false);
    expect(store.imports.transition("imp-1", ["reading"], { status: "ready" }, at)).toBe(true);
    expect(store.imports.findById("imp-1")?.status).toBe("ready");
  });

  it("keeps entries in file order, pages them and counts their outcomes", () => {
    const store = setUp();
    const entries = Array.from({ length: 120 }, (_, i) =>
      entry(i, i % 10 === 0 ? { outcome: "invalid", errorCode: "url_invalid" } : {}),
    );
    store.imports.insertEntries(entries);

    const firstPage = store.imports.listEntries({ importId: "imp-1", limit: 50 });
    const nextPage = store.imports.listEntries({ importId: "imp-1", afterPosition: 49, limit: 50 });
    const invalid = store.imports.listEntries({ importId: "imp-1", outcome: "invalid", limit: 5 });

    expect(firstPage.map((e) => e.position)).toEqual(Array.from({ length: 50 }, (_, i) => i));
    expect(nextPage[0]?.position).toBe(50);
    expect(invalid.map((e) => e.position)).toEqual([0, 10, 20, 30, 40]);
    expect(store.imports.listPendingEntries("imp-1", 3).map((e) => e.position)).toEqual([1, 2, 3]);
    expect(store.imports.countOutcomes("imp-1")).toMatchObject({ pending: 108, invalid: 12 });
  });

  it("lists the live items the import created", () => {
    const store = setUp();
    insertItem(store, "a");
    insertItem(store, "b");
    insertItem(store, "c");
    store.imports.insertEntries([
      entry(0, { outcome: "created", itemId: "a" }),
      entry(1, { outcome: "created", itemId: "b" }),
      entry(2, { outcome: "merged", itemId: "c" }),
      entry(3, { outcome: "created", itemId: "purged" }),
    ]);
    store.operations.insert({ id: "op-1", actor: "user", label: "Deleted", createdAt: at }, 0);
    store.trash.insertDeletion({
      id: "d-1",
      kind: "items",
      operationId: "op-1",
      createdAt: at,
    });
    store.trash.trash(["b"], "d-1", at);

    const ids = store.imports.listLiveCreatedItemIds("imp-1");

    expect(ids).toEqual(["a"]);
  });

  it("deletes the entries of imports finished before the cutoff", () => {
    const store = setUp();
    store.imports.insertEntries([entry(0), entry(1)]);
    store.imports.update("imp-1", { status: "done", finishedAt: at }, at);

    expect(store.imports.deleteEntriesOfFinishedBefore(at)).toBe(0);
    expect(store.imports.deleteEntriesOfFinishedBefore(new Date(at.getTime() + 1))).toBe(2);
    expect(store.imports.findById("imp-1")?.status).toBe("done");
  });
});

describe("jobsRepository batches", () => {
  it("counts a batch and leaves its jobs out of the plain list", () => {
    const store = setUp();
    for (const [i, batchId] of [
      [1, "imp-1"],
      [2, "imp-1"],
      [3, undefined],
    ] as const) {
      store.jobs.insert({
        id: `job-${i}`,
        type: "fetch_item",
        payload: {},
        maxAttempts: 3,
        runAt: at,
        createdAt: at,
        ...(batchId && { batchId }),
      });
    }
    expect(store.jobs.claimNext(["fetch_item"], at)?.id).toBe("job-1");
    store.jobs.complete("job-1", at);

    const batches = store.jobs.listActiveBatches(["fetch_item"]);
    const plain = store.jobs.list({ types: ["fetch_item"], group: "active", limit: 10, now: at });
    const batch = store.jobs.list({
      types: ["fetch_item"],
      group: "active",
      batchId: "imp-1",
      limit: 10,
      now: at,
    });

    expect(batches).toEqual([
      { id: "imp-1", title: "bookmarks.html", total: 2, active: 1, done: 1, failed: 0 },
    ]);
    expect(store.jobs.countBatch("imp-1")).toEqual({ total: 2, active: 1, done: 1, failed: 0 });
    expect(plain.jobs.map((j) => j.id)).toEqual(["job-3"]);
    expect(batch.jobs.map((j) => j.id)).toEqual(["job-2"]);
  });

  it("lists a batch's failed jobs with the others, since each one is an item to retry", () => {
    const store = setUp();
    for (const [i, batchId] of [
      [1, "imp-1"],
      [2, undefined],
    ] as const) {
      store.jobs.insert({
        id: `job-${i}`,
        type: "fetch_item",
        payload: {},
        maxAttempts: 1,
        runAt: at,
        createdAt: at,
        ...(batchId && { batchId }),
      });
      store.jobs.claimNext(["fetch_item"], at);
      store.jobs.fail(`job-${i}`, { code: "http_404", message: "Not Found" }, at);
    }

    const failed = store.jobs.list({ types: ["fetch_item"], group: "failed", limit: 10, now: at });

    expect(failed.jobs.map((j) => j.id).sort()).toEqual(["job-1", "job-2"]);
  });

  it("titles a job whose target is an import with the file name", () => {
    const store = setUp();
    store.jobs.insert({
      id: "job-1",
      type: "run_import",
      payload: { importId: "imp-1" },
      target: { kind: "import", id: "imp-1" },
      maxAttempts: 3,
      runAt: at,
      createdAt: at,
    });

    expect(store.jobs.findView("job-1", at)?.targetTitle).toBe("bookmarks.html");
  });
});

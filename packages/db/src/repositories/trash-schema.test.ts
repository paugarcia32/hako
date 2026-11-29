import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import type { Store } from "../models/store.js";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const at = new Date("2026-01-01T00:00:00.000Z");

function insertItem(store: Store, id: string) {
  store.items.insert({
    id,
    url: `https://example.com/${id}`,
    urlNormalized: `https://example.com/${id}`,
    title: id,
    titleSource: "default",
    type: "link",
    status: "inbox",
    createdBy: "user",
    fetchStatus: "ok",
    createdAt: at,
    updatedAt: at,
  });
}

function insertDeletion(store: Store, id: string, createdAt = at) {
  store.operations.insert({ id: `op-${id}`, actor: "user", label: "Deleted", createdAt }, 0);
  store.trash.insertDeletion({
    id,
    kind: "items",
    operationId: `op-${id}`,
    createdAt,
  });
}

describe("trash and undo migration", () => {
  it("gives every existing activity row its own operation and seeds the retention", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0005_smart_views"));
    const insert = db.$client.prepare(
      `INSERT INTO activity_log (id, actor, action, target_type, target_id, data, created_at)
       VALUES (?, 'user', ?, 'item', 'i1', '{}', ?)`,
    );
    insert.run("a1", "item.created", at.getTime());
    insert.run("a2", "item.updated", at.getTime());

    insertTestUser(db);
    runMigrations(db);

    const store = createTestStore(db);
    expect(store.activity.list().map((a) => [a.id, a.operationId])).toEqual([
      ["a1", "backfill:a1"],
      ["a2", "backfill:a2"],
    ]);
    expect(store.operations.findById("backfill:a2")).toMatchObject({ label: "item.updated" });
    expect(store.settings.get("trash.retentionDays")).toBe(30);
  });
});

describe("trash repository", () => {
  it("hides trashed items from the item repository and finds them in the trash", () => {
    const store = createTestStore(createTestDb().db);
    insertItem(store, "i1");
    insertItem(store, "i2");
    insertDeletion(store, "d1");

    expect(store.trash.trash(["i1", "i1"], "d1", at)).toEqual(["i1"]);

    expect(store.items.findById("i1")).toBeUndefined();
    expect(store.items.findByNormalizedUrl("https://example.com/i1")).toBeUndefined();
    expect(store.trash.findItem("i1")).toMatchObject({ deletionId: "d1", deletedAt: at });
    expect(store.trash.findItem("i2")).toBeUndefined();
    expect(store.trash.listDeletions({ limit: 10 }).deletions).toMatchObject([
      { id: "d1", itemCount: 1 },
    ]);
  });

  it("lists only deletions that still hold items, newest first, with a cursor", () => {
    const store = createTestStore(createTestDb().db);
    for (const id of ["i1", "i2", "i3"]) insertItem(store, id);
    insertDeletion(store, "d1", new Date(at.getTime() + 1));
    insertDeletion(store, "d2", new Date(at.getTime() + 2));
    insertDeletion(store, "d3", new Date(at.getTime() + 3));
    store.trash.trash(["i1"], "d1", at);
    store.trash.trash(["i2"], "d2", at);
    store.trash.trash(["i3"], "d3", at);
    store.trash.restore(["i2"]);

    const first = store.trash.listDeletions({ limit: 1 });
    const second = store.trash.listDeletions({
      limit: 1,
      ...(first.next && { after: first.next }),
    });

    expect(first.deletions.map((d) => d.id)).toEqual(["d3"]);
    expect(second.deletions.map((d) => d.id)).toEqual(["d1"]);
    expect(second.next).toBeUndefined();
    expect(store.trash.deleteEmptyDeletions()).toBe(1);
    expect(store.trash.findDeletion("d2")).toBeUndefined();
  });

  it("purges trashed rows with their links, content and queued jobs, never live ones", () => {
    const store = createTestStore(createTestDb().db);
    insertItem(store, "i1");
    insertItem(store, "i2");
    insertDeletion(store, "d1");
    store.tags.insert({
      id: "t1",
      name: "rust",
      createdBy: "user",
      status: "confirmed",
      createdAt: at,
      updatedAt: at,
    });
    store.items.setTags("i1", ["t1"], at);
    store.itemContent.upsert({ itemId: "i1", contentMd: "hello", wordCount: 1, extractedAt: at });
    store.jobs.insert({
      id: "j1",
      type: "fetch_item",
      payload: { itemId: "i1" },
      target: { kind: "item", id: "i1" },
      maxAttempts: 3,
      runAt: at,
      createdAt: at,
    });
    store.trash.trash(["i1"], "d1", at);

    store.jobs.deleteQueuedForItems(["i1"]);
    store.trash.purge(["i1", "i2"]);

    expect(store.trash.findItem("i1")).toBeUndefined();
    expect(store.items.findById("i2")).toBeDefined();
    expect(store.itemContent.find("i1")).toBeUndefined();
    expect(store.tags.listItemIds("t1")).toEqual([]);
    expect(store.jobs.findById("j1")).toBeUndefined();
  });
});

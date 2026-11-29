import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import type { Store } from "../models/store.js";
import type { TagRecord } from "../models/tag-record.js";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const at = new Date("2026-01-01T00:00:00.000Z");

function tag(id: string, name: string): TagRecord {
  return { id, name, createdBy: "user", status: "confirmed", createdAt: at, updatedAt: at };
}

function insertItem(store: Store, id: string) {
  store.items.insert({
    id,
    url: `https://${id}.com`,
    urlNormalized: `https://${id}.com/`,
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

describe("tag management migration", () => {
  it("keys existing tags by name, confirms them and takes the creator from the activity log", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0007_project_appearance"));
    const insert = db.$client.prepare("INSERT INTO tags (id, name, created_at) VALUES (?, ?, 5)");
    insert.run("t1", "rust");
    insert.run("t2", "k8s");
    db.$client.exec(`
      INSERT INTO operations (id, actor, label, created_at) VALUES ('op', 'apiKey:k1', 'x', 0);
      INSERT INTO activity_log (id, actor, action, target_type, target_id, data, operation_id, created_at)
        VALUES ('a1', 'apiKey:k1', 'tag.created', 'tag', 't2', '{}', 'op', 0);
    `);

    insertTestUser(db);
    runMigrations(db);

    const store = createTestStore(db);
    expect(
      store.tags.listWithStats().map((t) => [t.name, t.createdBy, t.status, t.updatedAt.getTime()]),
    ).toEqual([
      ["k8s", "apiKey:k1", "confirmed", 5],
      ["rust", "user", "confirmed", 5],
    ]);
    expect(store.tags.findByNames(["RUST"]).map((t) => t.id)).toEqual(["t1"]);
  });
});

describe("tags table", () => {
  it("keeps names unique case-insensitively and finds them in any case", () => {
    const store = createTestStore(createTestDb().db);
    store.tags.insert(tag("t1", "TypeScript"));

    expect(() => store.tags.insert(tag("t2", "typescript"))).toThrow(/UNIQUE/);
    expect(store.tags.findByNames(["TYPESCRIPT"]).map((t) => t.name)).toEqual(["TypeScript"]);
  });

  it("counts live items only and dates last use from their links", () => {
    const store = createTestStore(createTestDb().db);
    insertItem(store, "i1");
    insertItem(store, "i2");
    store.tags.insert(tag("t1", "rust"));
    store.tags.insertLinks("t1", [
      { itemId: "i1", createdAt: new Date(10) },
      { itemId: "i2", createdAt: new Date(20) },
    ]);
    store.operations.insert({ id: "op", actor: "user", label: "x", createdAt: at }, 0);
    store.trash.insertDeletion({
      id: "d1",
      kind: "items",
      operationId: "op",
      createdAt: at,
    });
    store.trash.trash(["i2"], "d1", at);

    expect(store.tags.findWithStats("t1")).toMatchObject({
      itemCount: 1,
      lastUsedAt: new Date(10),
    });
    expect(store.tags.liveItemIds(["t1"])).toEqual(["i1"]);
    expect(store.tags.listItemIds("t1").sort()).toEqual(["i1", "i2"]);
  });

  it("keeps the created_at of links an item keeps when its tags are set again", () => {
    const store = createTestStore(createTestDb().db);
    insertItem(store, "i1");
    store.tags.insert(tag("t1", "a"));
    store.tags.insert(tag("t2", "b"));
    store.items.setTags("i1", ["t1"], new Date(10));

    store.items.setTags("i1", ["t1", "t2"], new Date(20));

    expect(store.tags.listLinks("t1")).toEqual([{ itemId: "i1", createdAt: new Date(10) }]);
    expect(store.tags.listLinks("t2")).toEqual([{ itemId: "i1", createdAt: new Date(20) }]);
  });

  it("drops a duplicate dismissal with either tag", () => {
    const store = createTestStore(createTestDb().db);
    store.tags.insert(tag("t1", "docker"));
    store.tags.insert(tag("t2", "docker2"));
    store.tags.insertDismissal({ tagAId: "t1", tagBId: "t2" }, at);

    store.tags.delete("t2");

    expect(store.tags.listDismissals()).toEqual([]);
  });
});

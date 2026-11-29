import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0026_actor_and_target_checks"));
  return db;
}

function insertItem(db: ReturnType<typeof openDb>, id: string, title: string) {
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'link', 'inbox', 'user', 0, 0)`,
    )
    .run(id, `https://e.com/${id}`, `https://e.com/${id}`, title);
}

function matches(db: ReturnType<typeof openDb>, word: string) {
  return db.$client
    .prepare("SELECT item_id FROM items_fts WHERE items_fts MATCH ? ORDER BY item_id")
    .all(word);
}

function ftsRowsMatchItems(db: ReturnType<typeof openDb>) {
  const sql = db.$client;
  const missing = sql
    .prepare(
      `SELECT count(*) AS n FROM items AS i
       LEFT JOIN items_fts_rows AS r ON r.item_id = i.id
       LEFT JOIN items_fts AS f ON f.rowid = r.id AND f.item_id = i.id
       WHERE f.item_id IS NULL`,
    )
    .get();
  const extra = sql
    .prepare("SELECT (SELECT count(*) FROM items_fts) - (SELECT count(*) FROM items) AS n")
    .get();
  return { missing, extra };
}

describe("migration 0027 (search rowids and indexes)", () => {
  it("gives every existing item an FTS row it can be found by", () => {
    const db = setUp();
    insertItem(db, "a", "Zeppelin notes");
    insertItem(db, "b", "Other");

    insertTestUser(db);
    runMigrations(db);

    expect(matches(db, "zeppelin")).toEqual([{ item_id: "a" }]);
    expect(ftsRowsMatchItems(db)).toEqual({ missing: { n: 0 }, extra: { n: 0 } });
  });

  it("keeps items_fts in step through inserts, edits and deletes", () => {
    const db = setUp();
    insertItem(db, "old", "Before");
    runMigrations(db, migrationsUpTo("0027_search_rowids_and_indexes"));
    const sql = db.$client;

    insertItem(db, "new", "Fresh zeppelin");
    sql.prepare("UPDATE items SET title = 'Renamed zeppelin' WHERE id = 'old'").run();
    sql.prepare("UPDATE items SET updated_at = 1 WHERE id = 'new'").run();
    expect(matches(db, "zeppelin")).toEqual([{ item_id: "new" }, { item_id: "old" }]);
    expect(matches(db, "before")).toEqual([]);

    sql.prepare("DELETE FROM items WHERE id = 'new'").run();
    expect(matches(db, "zeppelin")).toEqual([{ item_id: "old" }]);
    expect(ftsRowsMatchItems(db)).toEqual({ missing: { n: 0 }, extra: { n: 0 } });
    expect(sql.prepare("SELECT count(*) AS n FROM items_fts_rows").get()).toEqual({ n: 1 });
  });
});

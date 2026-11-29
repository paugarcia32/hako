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
  runMigrations(db, migrationsUpTo("0027_search_rowids_and_indexes"));
  return db;
}

function insertItem(db: ReturnType<typeof openDb>, id: string, title: string, text: string) {
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'link', 'inbox', 'user', 0, 0)`,
    )
    .run(id, `https://e.com/${id}`, `https://e.com/${id}`, title);
  db.$client.prepare("INSERT INTO chunks (item_id, position, text) VALUES (?, 0, ?)").run(id, text);
}

function found(db: ReturnType<typeof openDb>, match: string) {
  const sql = db.$client;
  return {
    items: sql
      .prepare("SELECT item_id FROM items_fts WHERE items_fts MATCH ? ORDER BY 1")
      .all(match),
    chunks: sql
      .prepare(
        "SELECT c.item_id FROM chunks_fts JOIN chunks c ON c.id = chunks_fts.rowid WHERE chunks_fts MATCH ? ORDER BY 1",
      )
      .all(match),
  };
}

describe("migrations 0028 and 0029 (search prefix indexes, then without them)", () => {
  it("keeps what was indexed and finds it by a short prefix", () => {
    const db = setUp();
    insertItem(db, "a", "Zeppelin notes", "airships over the sea");

    insertTestUser(db);
    runMigrations(db);

    expect(found(db, '"ze"*')).toEqual({ items: [{ item_id: "a" }], chunks: [] });
    expect(found(db, '"air"*')).toEqual({ items: [], chunks: [{ item_id: "a" }] });
  });

  it("still indexes, edits and removes through the triggers", () => {
    const db = setUp();
    runMigrations(db, migrationsUpTo("0029_drop_search_prefix_indexes"));
    const sql = db.$client;

    insertItem(db, "b", "Blimp", "balloons");
    sql.prepare("UPDATE items SET title = 'Dirigible' WHERE id = 'b'").run();
    expect(found(db, '"di"*').items).toEqual([{ item_id: "b" }]);
    expect(found(db, '"ba"*').chunks).toEqual([{ item_id: "b" }]);

    sql.prepare("DELETE FROM items WHERE id = 'b'").run();
    expect(found(db, '"di"*').items).toEqual([]);
    expect(found(db, '"ba"*').chunks).toEqual([]);
  });
});

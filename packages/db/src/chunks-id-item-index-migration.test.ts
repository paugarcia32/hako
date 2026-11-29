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
  runMigrations(db, migrationsUpTo("0033_chunks_note_index_partial"));
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES ('i1', 'https://a.com/', 'https://a.com/', 'Item', 'article', 'inbox', 'user', 0, 0)`,
    )
    .run();
  db.$client.exec(
    "INSERT INTO chunks (item_id, position, text) VALUES ('i1', 0, 'lighthouse keepers'), ('i1', 1, 'and boats')",
  );
  return db;
}

describe("migration 0034 (chunks_id_item_idx)", () => {
  it("indexes the existing chunks, so search finds their item through it", () => {
    const db = setUp();

    insertTestUser(db);
    runMigrations(db);

    expect(
      db.$client
        .prepare(
          `SELECT c.item_id FROM chunks_fts JOIN chunks c INDEXED BY chunks_id_item_idx
           ON c.id = chunks_fts.rowid WHERE chunks_fts MATCH 'lighthouse'`,
        )
        .all(),
    ).toEqual([{ item_id: "i1" }]);
  });
});

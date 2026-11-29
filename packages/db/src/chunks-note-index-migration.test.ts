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
  runMigrations(db, migrationsUpTo("0032_operation_sessions"));
  const sql = db.$client;
  sql
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES ('i1', 'https://a.com/', 'https://a.com/', 'Item', 'article', 'inbox', 'user', 0, 0)`,
    )
    .run();
  sql
    .prepare(
      "INSERT INTO notes (id, item_id, author, body_md, created_at, updated_at) VALUES ('n1', 'i1', 'user', 'note', 0, 0)",
    )
    .run();
  sql.exec(`INSERT INTO chunks (item_id, note_id, position, text) VALUES
    ('i1', NULL, 0, 'from the page'), ('i1', 'n1', 0, 'from the note')`);
  return db;
}

describe("migration 0033 (partial chunks_note_idx)", () => {
  it("keeps every chunk and indexes only note chunks", () => {
    const db = setUp();

    insertTestUser(db);
    runMigrations(db);

    const sql = db.$client;
    expect(sql.prepare("SELECT text FROM chunks ORDER BY text").all()).toEqual([
      { text: "from the note" },
      { text: "from the page" },
    ]);
    expect(
      sql.prepare("SELECT sql FROM sqlite_master WHERE name = 'chunks_note_idx'").get(),
    ).toEqual({ sql: expect.stringContaining("IS NOT NULL") });
    expect(
      sql
        .prepare("SELECT count(*) AS n FROM chunks INDEXED BY chunks_note_idx WHERE note_id = 'n1'")
        .get(),
    ).toEqual({ n: 1 });
  });
});

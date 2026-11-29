import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

const at = Date.parse("2026-01-01T10:00:00.000Z");

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0024_bcnf_and_checks"));
  return db;
}

describe("migration 0025 (naming conventions)", () => {
  it("renames columns and keeps their values", () => {
    const db = setUp();
    const sql = db.$client;
    sql
      .prepare(
        "INSERT INTO operations (id, actor, label, created_at) VALUES ('op', 'user', 'Did', ?)",
      )
      .run(at);
    sql
      .prepare(
        "INSERT INTO operations (id, actor, label, undo_of, created_at) VALUES ('undo', 'user', 'Undid', 'op', ?)",
      )
      .run(at);
    sql
      .prepare(
        `INSERT INTO items (id, url, url_normalized, title, type, status, source, lang, created_at, updated_at)
         VALUES ('i1', 'https://a.example', 'https://a.example', 't', 'video', 'inbox', 'apiKey:k1', 'en', ?, ?)`,
      )
      .run(at, at);
    sql
      .prepare(
        `INSERT INTO assets (id, item_id, kind, source, mime, bytes, sha256, created_at, file_kind, pages)
         VALUES ('a1', 'i1', 'file', 'user', 'application/pdf', 1, 'sha', ?, 'pdf', 3)`,
      )
      .run(at);
    sql.prepare("INSERT INTO chunks (item_id, ord, text) VALUES ('i1', 2, 'zeppelin')").run();
    sql
      .prepare(
        `INSERT INTO item_transcripts (item_id, language, auto, segments, chapters, created_at, updated_at)
         VALUES ('i1', 'en', 1, '[]', '[]', ?, ?)`,
      )
      .run(at, at);
    sql
      .prepare(
        `INSERT INTO activity_log (id, action, target_type, target_id, data, operation_id, created_at)
         VALUES ('l1', 'item.created', 'item', 'i1', '{}', 'op', ?)`,
      )
      .run(at);
    sql
      .prepare(
        `INSERT INTO imports (id, status, format, filename, bytes, actor, created_at, updated_at)
         VALUES ('imp', 'ready', 'urls', 'a.txt', 1, 'user', ?, ?)`,
      )
      .run(at, at);
    sql
      .prepare(
        `INSERT INTO exports (id, status, format, scope, filename, actor, items, files, created_at, updated_at)
         VALUES ('exp', 'done', 'hako', '{}', 'a.zip', 'user', 4, 2, ?, ?)`,
      )
      .run(at, at);

    insertTestUser(db);
    runMigrations(db);

    const row = (query: string) => sql.prepare(query).get();
    expect(row("SELECT undoes_operation_id FROM operations WHERE id = 'undo'")).toEqual({
      undoes_operation_id: "op",
    });
    expect(row("SELECT created_by, language FROM items")).toEqual({
      created_by: "apiKey:k1",
      language: "en",
    });
    expect(row("SELECT mime_type, page_count FROM assets")).toEqual({
      mime_type: "application/pdf",
      page_count: 3,
    });
    expect(row("SELECT position FROM chunks")).toEqual({ position: 2 });
    expect(row("SELECT is_auto_generated FROM item_transcripts")).toEqual({ is_auto_generated: 1 });
    expect(row("SELECT target_kind FROM activity_log")).toEqual({ target_kind: "item" });
    expect(row("SELECT created_by FROM imports")).toEqual({ created_by: "user" });
    expect(row("SELECT created_by, item_count, file_count FROM exports")).toEqual({
      created_by: "user",
      item_count: 4,
      file_count: 2,
    });
    const indexes = sql
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'operations'")
      .all();
    expect(indexes).toContainEqual({ name: "operations_undoes_operation_idx" });
    expect(indexes).not.toContainEqual({ name: "operations_undo_of_idx" });
    expect(
      sql.prepare("SELECT rowid FROM chunks_fts WHERE chunks_fts MATCH 'zeppelin'").all(),
    ).toHaveLength(1);
  });
});

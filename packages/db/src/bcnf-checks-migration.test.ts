import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { createTestStore } from "./testing/create-test-store.js";
import { insertTestUser } from "./testing/insert-test-user.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

const bcnf = "0024_bcnf_and_checks";
const at = Date.parse("2026-01-01T10:00:00.000Z");

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0023_chunk_start_seconds"));
  return db;
}

function insertItem(
  db: ReturnType<typeof openDb>,
  id: string,
  {
    titleSource = "default",
    editedFields = "[]",
    status = "inbox",
    archivedAt = null as number | null,
  } = {},
) {
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, title_source, edited_fields, type, status, source, created_at, updated_at, archived_at)
       VALUES (?, ?, ?, ?, ?, ?, 'link', ?, 'user', ?, ?, ?)`,
    )
    .run(
      id,
      `https://example.com/${id}`,
      `https://example.com/${id}`,
      `title ${id}`,
      titleSource,
      editedFields,
      status,
      at,
      at,
      archivedAt,
    );
}

describe("migration 0024 (BCNF and checks)", () => {
  it("keeps a hand-written title only in title_source", () => {
    const db = setUp();
    insertItem(db, "both", { titleSource: "user", editedFields: '["title","description"]' });
    insertItem(db, "list-only", { titleSource: "extracted", editedFields: '["title"]' });
    insertItem(db, "untouched", { titleSource: "extracted", editedFields: '["image"]' });

    insertTestUser(db);
    runMigrations(db);

    const rows = db.$client
      .prepare("SELECT id, title_source, edited_fields FROM items ORDER BY id")
      .all();
    expect(rows).toEqual([
      { id: "both", title_source: "user", edited_fields: '["description"]' },
      { id: "list-only", title_source: "user", edited_fields: "[]" },
      { id: "untouched", title_source: "extracted", edited_fields: '["image"]' },
    ]);
    const store = createTestStore(db);
    expect(store.items.findById("both")?.editedFields).toEqual(["title", "description"]);
    expect(store.items.findById("untouched")?.editedFields).toEqual(["image"]);
  });

  it("gives archived items an archived_at and takes it from the others", () => {
    const db = setUp();
    insertItem(db, "archived", { status: "archived" });
    insertItem(db, "inbox", { status: "inbox", archivedAt: at });

    insertTestUser(db);
    runMigrations(db);

    const rows = db.$client.prepare("SELECT id, archived_at FROM items ORDER BY id").all();
    expect(rows).toEqual([
      { id: "archived", archived_at: at },
      { id: "inbox", archived_at: null },
    ]);
  });

  it("clears the size of file assets and keeps the size of images", () => {
    const db = setUp();
    const insert = db.$client.prepare(
      `INSERT INTO assets (id, kind, source, mime, width, height, bytes, sha256, created_at, file_kind)
       VALUES (?, ?, 'user', ?, ?, ?, 1, 'sha', ?, ?)`,
    );
    insert.run("img", "image", "image/png", 640, 480, at, null);
    insert.run("pdf", "file", "application/pdf", 0, 0, at, "pdf");

    insertTestUser(db);
    runMigrations(db);

    const rows = db.$client.prepare("SELECT id, width, height FROM assets ORDER BY id").all();
    expect(rows).toEqual([
      { id: "img", width: 640, height: 480 },
      { id: "pdf", width: null, height: null },
    ]);
  });

  it("reads the actor of activity and deletions from their operation", () => {
    const db = setUp();
    const sql = db.$client;
    sql
      .prepare(
        "INSERT INTO operations (id, actor, label, created_at) VALUES ('op', 'apiKey:k1', 'Did it', ?)",
      )
      .run(at);
    sql
      .prepare(
        `INSERT INTO activity_log (id, actor, action, target_type, target_id, data, operation_id, created_at)
         VALUES ('a1', 'apiKey:k1', 'item.created', 'item', 'i1', '{}', 'op', ?)`,
      )
      .run(at);
    sql
      .prepare(
        "INSERT INTO deletions (id, kind, actor, operation_id, created_at) VALUES ('d1', 'items', 'apiKey:k1', 'op', ?)",
      )
      .run(at);

    insertTestUser(db);
    runMigrations(db);

    const columns = (table: string) =>
      sql
        .prepare(`SELECT name FROM pragma_table_info('${table}')`)
        .all()
        .map((c) => (c as { name: string }).name);
    expect(columns("activity_log")).not.toContain("actor");
    expect(columns("deletions")).not.toContain("actor");
    const store = createTestStore(db);
    expect(store.activity.listForOperation("op").map((a) => a.actor)).toEqual(["apiKey:k1"]);
    expect(store.trash.findDeletion("d1")?.actor).toBe("apiKey:k1");
  });

  it("keeps the items_fts triggers on the rebuilt table", () => {
    const db = setUp();
    insertItem(db, "old");
    runMigrations(db, migrationsUpTo(bcnf));
    insertItem(db, "new");
    db.$client.prepare("UPDATE items SET title = 'zeppelin' WHERE id = 'old'").run();

    const match = (word: string) =>
      db.$client.prepare("SELECT item_id FROM items_fts WHERE items_fts MATCH ?").all(word);
    expect(match("zeppelin")).toEqual([{ item_id: "old" }]);
    expect(match("new")).toEqual([{ item_id: "new" }]);
  });

  it("rejects values and combinations the checks forbid", () => {
    const db = setUp();
    runMigrations(db, migrationsUpTo(bcnf));
    const sql = db.$client;

    expect(() => insertItem(db, "bad-status", { status: "starred" })).toThrow(/items_status_check/);
    expect(() => insertItem(db, "bad-archive", { status: "archived" })).toThrow(
      /items_archived_check/,
    );
    expect(() => insertItem(db, "bad-title", { editedFields: '["title"]' })).toThrow(
      /items_edited_fields_check/,
    );
    sql
      .prepare(
        `INSERT INTO tags (id, name, name_key, created_by, status, created_at, updated_at)
         VALUES (?, ?, ?, 'user', 'confirmed', ?, ?)`,
      )
      .run("a", "a", "a", at, at);
    sql
      .prepare(
        `INSERT INTO tags (id, name, name_key, created_by, status, created_at, updated_at)
         VALUES (?, ?, ?, 'user', 'confirmed', ?, ?)`,
      )
      .run("b", "b", "b", at, at);
    expect(() =>
      sql
        .prepare(
          "INSERT INTO tag_duplicate_dismissals (tag_a_id, tag_b_id, created_at) VALUES ('b', 'a', ?)",
        )
        .run(at),
    ).toThrow(/tag_duplicate_dismissals_order_check/);
  });
});

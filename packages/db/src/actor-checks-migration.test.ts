import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

const actorChecks = "0026_actor_and_target_checks";
const at = Date.parse("2026-01-01T10:00:00.000Z");

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0025_naming_conventions"));
  return db;
}

function insertItem(db: ReturnType<typeof openDb>, id: string, createdBy = "user") {
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'link', 'inbox', ?, ?, ?)`,
    )
    .run(
      id,
      `https://example.com/${id}`,
      `https://example.com/${id}`,
      `title ${id}`,
      createdBy,
      at,
      at,
    );
}

function insertFeed(
  db: ReturnType<typeof openDb>,
  id: string,
  destination: string,
  projectId: string | null,
) {
  db.$client
    .prepare(
      `INSERT INTO feeds (id, url, kind, title, destination, destination_project_id, next_fetch_at, created_by, created_at, updated_at)
       VALUES (?, ?, 'rss', ?, ?, ?, ?, 'user', ?, ?)`,
    )
    .run(id, `https://example.com/${id}.xml`, id, destination, projectId, at, at, at);
}

function insertProject(db: ReturnType<typeof openDb>, id: string) {
  db.$client
    .prepare("INSERT INTO projects (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)")
    .run(id, id, at, at);
}

describe("migration 0026 (actor and target checks)", () => {
  it("drops the project of a feed that no longer saves to a project", () => {
    const db = setUp();
    insertProject(db, "p1");
    insertFeed(db, "stale", "inbox", "p1");
    insertFeed(db, "kept", "project", "p1");

    insertTestUser(db);
    runMigrations(db);

    const rows = db.$client
      .prepare("SELECT id, destination_project_id FROM feeds ORDER BY id")
      .all();
    expect(rows).toEqual([
      { id: "kept", destination_project_id: "p1" },
      { id: "stale", destination_project_id: null },
    ]);
  });

  it("keeps existing actors and the items_fts triggers", () => {
    const db = setUp();
    insertItem(db, "old", "apiKey:k1");

    runMigrations(db, migrationsUpTo(actorChecks));
    insertItem(db, "new", "feed:f1");
    db.$client.prepare("UPDATE items SET title = 'zeppelin' WHERE id = 'old'").run();

    const match = (word: string) =>
      db.$client.prepare("SELECT item_id FROM items_fts WHERE items_fts MATCH ?").all(word);
    expect(match("zeppelin")).toEqual([{ item_id: "old" }]);
    expect(match("new")).toEqual([{ item_id: "new" }]);
    expect(db.$client.prepare("SELECT created_by FROM items WHERE id = 'old'").get()).toEqual({
      created_by: "apiKey:k1",
    });
  });

  it("rejects actors that are not an actor ref", () => {
    const db = setUp();
    runMigrations(db, migrationsUpTo(actorChecks));

    insertItem(db, "system", "system");
    for (const actor of ["robot", "APIKEY:k1", "apiKey:", "feed:"]) {
      expect(() => insertItem(db, actor, actor)).toThrow(/items_created_by_check/);
    }
    expect(() =>
      db.$client
        .prepare(
          "INSERT INTO operations (id, actor, label, created_at) VALUES ('o', 'bot', 'x', ?)",
        )
        .run(at),
    ).toThrow(/operations_actor_check/);
  });

  it("rejects an unknown activity target and a project on a non-project feed", () => {
    const db = setUp();
    runMigrations(db, migrationsUpTo(actorChecks));
    insertProject(db, "p1");
    db.$client
      .prepare("INSERT INTO operations (id, actor, label, created_at) VALUES ('o', 'user', 'x', ?)")
      .run(at);

    expect(() =>
      db.$client
        .prepare(
          `INSERT INTO activity_log (id, action, target_kind, target_id, data, operation_id, created_at)
           VALUES ('a', 'item.created', 'widget', 't', '{}', 'o', ?)`,
        )
        .run(at),
    ).toThrow(/activity_log_target_kind_check/);
    expect(() => insertFeed(db, "f", "inbox", "p1")).toThrow(/feeds_destination_project_check/);
  });
});

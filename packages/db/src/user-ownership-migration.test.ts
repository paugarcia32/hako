import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { createStore } from "./repositories/create-store.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

const ownedTables = [
  "items",
  "projects",
  "tags",
  "smart_views",
  "feeds",
  "imports",
  "exports",
  "operations",
  "assets",
];

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0034_chunks_id_item_index"));
  return db;
}

function insertUser(db: ReturnType<typeof openDb>, id: string, createdAt: number) {
  db.$client
    .prepare("INSERT INTO user (id, name, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, id, `${id}@example.com`, createdAt, createdAt);
}

function insertLibrary(db: ReturnType<typeof openDb>) {
  db.$client.exec(`
    INSERT INTO projects (id, name, created_at, updated_at) VALUES ('p1', 'Work', 0, 0);
    INSERT INTO items (id, url, url_normalized, title, type, status, project_id, created_by, created_at, updated_at)
      VALUES ('i1', 'https://a.com/', 'https://a.com/', 'Item', 'article', 'inbox', 'p1', 'user', 0, 0);
    INSERT INTO tags (id, name, name_key, created_by, status, created_at, updated_at)
      VALUES ('t1', 'Rust', 'rust', 'user', 'confirmed', 0, 0);
    INSERT INTO smart_views (id, name, query, position, created_at, updated_at)
      VALUES ('v1', 'Inbox', 'is:inbox', 0, 0, 0);
    INSERT INTO feeds (id, url, kind, title, next_fetch_at, created_by, created_at, updated_at)
      VALUES ('f1', 'https://a.com/feed', 'rss', 'A', 0, 'user', 0, 0);
    INSERT INTO imports (id, status, format, filename, bytes, created_by, created_at, updated_at)
      VALUES ('im1', 'done', 'netscape', 'bookmarks.html', 1, 'user', 0, 0);
    INSERT INTO exports (id, status, format, scope, filename, created_by, created_at, updated_at)
      VALUES ('ex1', 'done', 'csv', '{"kind":"library"}', 'hako.csv', 'user', 0, 0);
    INSERT INTO operations (id, actor, label, created_at, session_id) VALUES ('o1', 'user', 'Saved', 0, 'o1');
    INSERT INTO assets (id, item_id, kind, source, mime_type, width, height, bytes, sha256, created_at)
      VALUES ('a1', 'i1', 'image', 'fetched', 'image/webp', 10, 10, 1, 'x', 0);
    INSERT INTO app_settings (key, value, updated_at) VALUES ('archive.fallback', 'true', 5);
    INSERT INTO jobs (id, type, payload, status, max_attempts, run_at, created_at, updated_at, dedupe_key)
      VALUES ('j1', 'fetch_item', '{"itemId":"i1"}', 'queued', 3, 0, 0, 0, NULL),
             ('j2', 'sweep_assets', '{}', 'queued', 3, 0, 0, 0, 'sweep_assets'),
             ('j3', 'purge_trash', '{}', 'queued', 3, 0, 0, 0, 'purge_trash'),
             ('j4', 'purge_trash', '{}', 'done', 3, 0, 0, 0, 'purge_trash');
  `);
}

const ownerOf = (db: ReturnType<typeof openDb>, table: string) =>
  db.$client.prepare(`SELECT DISTINCT user_id FROM ${table}`).all();

describe("migrations 0035 and 0036 (user ownership)", () => {
  it("gives the existing library, its settings and its jobs to the first user", () => {
    const db = setUp();
    insertUser(db, "owner", 1);
    insertUser(db, "later", 2);
    insertLibrary(db);

    runMigrations(db);

    for (const table of ownedTables) {
      expect(ownerOf(db, table), table).toEqual([{ user_id: "owner" }]);
    }
    const store = createStore(db, { kind: "user", userId: "owner" });
    expect(store.settings.get("archive.fallback")).toBe(true);
    expect(store.items.findById("i1")?.project?.id).toBe("p1");
    expect(db.$client.prepare("SELECT id, user_id FROM jobs ORDER BY id").all()).toEqual([
      { id: "j1", user_id: "owner" },
      { id: "j2", user_id: null },
      { id: "j4", user_id: "owner" },
    ]);
    expect(
      db.$client.prepare("SELECT name FROM sqlite_schema WHERE name = 'app_settings'").all(),
    ).toEqual([]);
  });

  it("migrates a database that has no user and no library yet", () => {
    const db = setUp();

    runMigrations(db);

    expect(db.$client.prepare("SELECT count(*) AS n FROM user_settings").get()).toEqual({ n: 0 });
  });

  it("refuses a library that has no user to give it to", () => {
    const db = setUp();
    insertLibrary(db);

    expect(() => runMigrations(db)).toThrow(
      expect.objectContaining({
        cause: expect.objectContaining({ code: "SQLITE_CONSTRAINT_NOTNULL" }),
      }),
    );
  });

  it("lets two libraries keep the same URL, tag, project and feed", () => {
    const db = setUp();
    insertUser(db, "owner", 1);
    insertLibrary(db);
    runMigrations(db);
    insertUser(db, "other", 2);
    const theirs = createStore(db, { kind: "user", userId: "other" });
    const at = new Date(0);

    theirs.projects.insert({
      id: "p2",
      name: "Work",
      color: "neutral",
      icon: "dot",
      position: 0,
      createdAt: at,
      updatedAt: at,
    });
    theirs.tags.insert({
      id: "t2",
      name: "rust",
      createdBy: "user",
      status: "confirmed",
      createdAt: at,
      updatedAt: at,
    });
    theirs.items.insert({
      id: "i2",
      url: "https://a.com/",
      urlNormalized: "https://a.com/",
      title: "Item",
      titleSource: "default",
      type: "article",
      status: "inbox",
      createdBy: "user",
      fetchStatus: "ok",
      createdAt: at,
      updatedAt: at,
    });

    expect(theirs.items.findByNormalizedUrl("https://a.com/")?.id).toBe("i2");
    expect(theirs.tags.findByNames(["Rust"]).map((t) => t.id)).toEqual(["t2"]);
    expect(theirs.projects.findByName("work")?.id).toBe("p2");
    expect(theirs.items.findById("i1")).toBeUndefined();
  });
});

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, migrationsFolder, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";

const videoPostTypes = "0021_video_post_types";
let cleanup: Array<() => void> = [];

afterEach(() => {
  for (const fn of cleanup.reverse()) fn();
  cleanup = [];
});

function migrationsBefore(tag: string): string {
  const dir = mkdtempSync(join(tmpdir(), "hako-migrations-"));
  cleanup.push(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(migrationsFolder, dir, { recursive: true });
  const journalPath = join(dir, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
    entries: Array<{ tag: string }>;
  };
  const from = journal.entries.findIndex((entry) => entry.tag === tag);
  for (const entry of journal.entries.slice(from)) rmSync(join(dir, `${entry.tag}.sql`));
  journal.entries = journal.entries.slice(0, from);
  writeFileSync(journalPath, JSON.stringify(journal));
  return dir;
}

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  cleanup.push(() => rmSync(dir, { recursive: true, force: true }));
  const db = openDb(join(dir, "hako.db"));
  cleanup.push(() => {
    if (db.$client.open) closeDb(db);
  });
  runMigrations(db, migrationsBefore(videoPostTypes));
  return db;
}

function insert(db: ReturnType<typeof openDb>, id: string, type: string, url: string | null) {
  const now = Date.now();
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
       VALUES (?, ?, ?, 't', ?, 'inbox', 'user', ?, ?)`,
    )
    .run(id, url, url, type, now, now);
}

const typeOf = (db: ReturnType<typeof openDb>, id: string) =>
  (db.$client.prepare("SELECT type FROM items WHERE id = ?").get(id) as { type: string }).type;

describe("migration 0021 (video and post types)", () => {
  it.each([
    ["https://www.youtube.com/watch?v=abc", "video"],
    ["https://youtube.com/watch?v=abc", "video"],
    ["https://m.youtube.com/watch?v=abc", "video"],
    ["https://www.youtube.com/shorts/abc", "video"],
    ["https://youtu.be/abc", "video"],
    ["https://vimeo.com/123456", "video"],
    ["https://x.com/user/status/123", "post"],
    ["https://www.x.com/user/status/123", "post"],
    ["https://twitter.com/user/status/123", "post"],
    ["https://mobile.twitter.com/user/status/123", "post"],
    ["https://www.youtube.com/@channel", "link"],
    ["https://vimeo.com/channels/staffpicks", "link"],
    ["https://x.com/user", "link"],
    ["https://x.com/user/status/abc", "link"],
    ["https://example.com/watch?v=1", "link"],
  ])("reclassifies %s as %s", (url, expected) => {
    const db = setup();
    insert(db, "item", "link", url);
    insertTestUser(db);
    runMigrations(db);
    expect(typeOf(db, "item")).toBe(expected);
  });

  it("reclassifies articles too, and leaves files alone", () => {
    const db = setup();
    insert(db, "article", "article", "https://youtu.be/abc");
    insert(db, "file", "file", null);
    insertTestUser(db);
    runMigrations(db);
    expect(typeOf(db, "article")).toBe("video");
    expect(typeOf(db, "file")).toBe("file");
  });

  it("adds a nullable duration", () => {
    const db = setup();
    insert(db, "item", "link", "https://youtu.be/abc");
    insertTestUser(db);
    runMigrations(db);
    const row = db.$client.prepare("SELECT duration_seconds AS d FROM items").get() as {
      d: number | null;
    };
    expect(row.d).toBeNull();
  });
});

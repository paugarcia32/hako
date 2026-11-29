import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, migrationsFolder, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";

const itemTranscript = "0022_item_author_transcript";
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
  runMigrations(db, migrationsBefore(itemTranscript));
  return db;
}

function insertItem(db: ReturnType<typeof openDb>, id: string) {
  const now = Date.now();
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
       VALUES (?, ?, ?, 't', 'video', 'inbox', 'user', ?, ?)`,
    )
    .run(id, `https://example.com/${id}`, `https://example.com/${id}`, now, now);
}

describe("migration 0022 (author, publication date and transcripts)", () => {
  it("adds nullable author and published_at to existing items", () => {
    const db = setup();
    insertItem(db, "item");
    insertTestUser(db);
    runMigrations(db);
    const row = db.$client.prepare("SELECT author, published_at FROM items").get() as {
      author: string | null;
      published_at: number | null;
    };
    expect(row).toEqual({ author: null, published_at: null });
  });

  it("creates item_transcripts, deleted with its item", () => {
    const db = setup();
    insertItem(db, "item");
    insertTestUser(db);
    runMigrations(db);
    db.$client
      .prepare(
        `INSERT INTO item_transcripts (item_id, language, is_auto_generated, segments, chapters, created_at, updated_at)
         VALUES ('item', 'en', 1, '[]', '[]', 1, 1)`,
      )
      .run();
    db.$client.prepare("DELETE FROM items WHERE id = 'item'").run();
    const count = db.$client.prepare("SELECT count(*) AS n FROM item_transcripts").get() as {
      n: number;
    };
    expect(count.n).toBe(0);
  });
});

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, migrationsFolder, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";

const chunkStart = "0023_chunk_start_seconds";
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
  runMigrations(db, migrationsBefore(chunkStart));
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

describe("migration 0023 (chunk start times)", () => {
  it("adds nullable start_seconds to existing chunks and index_version to transcripts", () => {
    const db = setup();
    insertItem(db, "item");
    db.$client
      .prepare("INSERT INTO chunks (item_id, ord, text) VALUES ('item', 0, 'old text')")
      .run();
    db.$client
      .prepare(
        `INSERT INTO item_transcripts (item_id, language, auto, segments, chapters, created_at, updated_at)
         VALUES ('item', 'en', 1, '[]', '[]', 1, 1)`,
      )
      .run();
    insertTestUser(db);
    runMigrations(db);
    const chunk = db.$client.prepare("SELECT start_seconds FROM chunks").get();
    const transcript = db.$client.prepare("SELECT index_version FROM item_transcripts").get();
    expect(chunk).toEqual({ start_seconds: null });
    expect(transcript).toEqual({ index_version: null });
  });

  it("keeps the chunks_fts triggers working", () => {
    const db = setup();
    insertItem(db, "item");
    insertTestUser(db);
    runMigrations(db);
    db.$client
      .prepare(
        "INSERT INTO chunks (item_id, position, text, start_seconds) VALUES ('item', 0, 'zeppelin', 12.5)",
      )
      .run();
    const found = () =>
      db.$client.prepare("SELECT rowid FROM chunks_fts WHERE chunks_fts MATCH 'zeppelin'").all();
    expect(found()).toHaveLength(1);
    db.$client.prepare("UPDATE chunks SET start_seconds = 30").run();
    expect(found()).toHaveLength(1);
    db.$client.prepare("DELETE FROM chunks").run();
    expect(found()).toHaveLength(0);
  });
});

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, migrationsFolder, openDb, runMigrations } from "../open-db.js";
import { createTestDb } from "../testing/index.js";

const at = Date.parse("2026-01-01T00:00:00.000Z");

function migrationsUpTo(tag: string): string {
  const dir = mkdtempSync(join(tmpdir(), "hako-migrations-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(migrationsFolder, dir, { recursive: true });
  const journalPath = join(dir, "meta", "_journal.json");
  const journal: { entries: { tag: string }[] } = JSON.parse(readFileSync(journalPath, "utf8"));
  const end = journal.entries.findIndex((e) => e.tag === tag);
  writeFileSync(
    journalPath,
    JSON.stringify({ ...journal, entries: journal.entries.slice(0, end + 1) }),
  );
  return dir;
}

describe("ingestion migration", () => {
  it("marks items saved before it as pending with a default title source", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0002_items"));
    db.$client
      .prepare(
        `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
         VALUES ('i1', 'https://a.com', 'https://a.com/', 't', 'link', 'inbox', 'user', ?, ?)`,
      )
      .run(at, at);

    runMigrations(db);

    expect(db.$client.prepare("SELECT fetch_status, title_source FROM items").get()).toEqual({
      fetch_status: "pending",
      title_source: "default",
    });
  });

  it("deletes an item's content with the item", () => {
    const { db } = createTestDb();
    const sql = db.$client;
    sql
      .prepare(
        `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
         VALUES ('i1', 'https://a.com', 'https://a.com/', 't', 'article', 'inbox', 'user', ?, ?)`,
      )
      .run(at, at);
    sql.prepare("INSERT INTO item_content VALUES ('i1', '# Hi', 1, ?)").run(at);

    sql.exec("DELETE FROM items");

    expect(sql.prepare("SELECT count(*) AS n FROM item_content").get()).toEqual({ n: 0 });
  });
});

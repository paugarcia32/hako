import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, migrationsFolder, openDb, runMigrations } from "./open-db.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

// The 0015 migration rebuilds `items`: rows, children, FTS triggers and constraints must survive.
const fileUpload = "0015_file_upload";
let cleanup: Array<() => void> = [];

afterEach(() => {
  for (const fn of cleanup.reverse()) fn();
  cleanup = [];
});

function migrationsUpTo14(): string {
  const dir = mkdtempSync(join(tmpdir(), "hako-migrations-"));
  cleanup.push(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(migrationsFolder, dir, { recursive: true });
  const journalPath = join(dir, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
    entries: Array<{ tag: string }>;
  };
  // The migrator only runs migrations newer than the last applied one: 0015 and every later one
  // go, so the full run afterwards applies them in order.
  const from = journal.entries.findIndex((entry) => entry.tag === fileUpload);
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
  runMigrations(db, migrationsUpTo14());
  return db;
}

function insertLink(db: ReturnType<typeof openDb>, id: string, url: string, title: string) {
  const now = Date.now();
  db.$client
    .prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'link', 'inbox', 'user', ?, ?)`,
    )
    .run(id, url, url, title, now, now);
}

describe("migration 0015 (file upload)", () => {
  it("keeps existing items, their children and the search index", () => {
    const db = setup();
    insertLink(db, "item-1", "https://example.com/a", "Quarterly report");
    db.$client
      .prepare(`INSERT INTO chunks (item_id, ord, text) VALUES ('item-1', 0, 'revenue grew')`)
      .run();
    db.$client
      .prepare(
        `INSERT INTO assets (id, item_id, kind, source, mime, width, height, bytes, sha256, created_at)
         VALUES ('asset-1', 'item-1', 'image', 'user', 'image/webp', 10, 10, 1, 'abc', ?)`,
      )
      .run(Date.now());

    runMigrations(db);

    const count = (table: string) =>
      (db.$client.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    expect(count("items")).toBe(1);
    expect(count("chunks")).toBe(1);
    expect(count("assets")).toBe(1);
  });

  it("keeps the FTS triggers working on the rebuilt table", () => {
    const db = setup();
    runMigrations(db, migrationsUpTo(fileUpload));

    insertLink(db, "item-2", "https://example.com/b", "Pricing notes");
    const found = db.$client
      .prepare(`SELECT item_id FROM items_fts WHERE items_fts MATCH 'pricing'`)
      .all() as Array<{ item_id: string }>;
    expect(found.map((row) => row.item_id)).toEqual(["item-2"]);
  });

  it("refuses a link without URL and a file with a URL", () => {
    const db = setup();
    runMigrations(db, migrationsUpTo(fileUpload));
    const now = Date.now();
    const insert = (type: string, url: string | null) =>
      db.$client
        .prepare(
          `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
           VALUES (?, ?, ?, 't', ?, 'inbox', 'user', ?, ?)`,
        )
        .run(`${type}-${url}-${now}`, url, url, type, now, now);

    expect(() => insert("link", null)).toThrow(/CHECK constraint/);
    expect(() => insert("file", "https://example.com/x.pdf")).toThrow(/CHECK constraint/);
  });

  it("keeps URLs unique among links, but allows many files", () => {
    const db = setup();
    runMigrations(db, migrationsUpTo(fileUpload));
    insertLink(db, "link-a", "https://example.com/same", "A");
    expect(() => insertLink(db, "link-b", "https://example.com/same", "B")).toThrow(
      /UNIQUE constraint/,
    );

    const now = Date.now();
    const insertFile = (id: string) =>
      db.$client
        .prepare(
          `INSERT INTO items (id, url, url_normalized, title, type, status, source, created_at, updated_at)
           VALUES (?, NULL, NULL, ?, 'file', 'inbox', 'user', ?, ?)`,
        )
        .run(id, id, now, now);
    insertFile("file-a");
    expect(() => insertFile("file-b")).not.toThrow();
  });
});

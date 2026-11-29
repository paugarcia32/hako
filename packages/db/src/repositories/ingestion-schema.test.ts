import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestDb } from "../testing/index.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const at = Date.parse("2026-01-01T00:00:00.000Z");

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

    insertTestUser(db);
    runMigrations(db);

    expect(db.$client.prepare("SELECT fetch_status, title_source FROM items").get()).toEqual({
      fetch_status: "pending",
      title_source: "default",
    });
  });

  it("deletes an item's content with the item", () => {
    const { db } = createTestDb();
    const sql = db.$client;
    insertTestUser(db);
    sql
      .prepare(
        `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
         VALUES ('user-owner@example.com', 'i1', 'https://a.com', 'https://a.com/', 't', 'article', 'inbox', 'user', ?, ?)`,
      )
      .run(at, at);
    sql
      .prepare(
        "INSERT INTO item_content (item_id, content_md, word_count, extracted_at) VALUES ('i1', '# Hi', 1, ?)",
      )
      .run(at);

    sql.exec("DELETE FROM items");

    expect(sql.prepare("SELECT count(*) AS n FROM item_content").get()).toEqual({ n: 0 });
  });
});

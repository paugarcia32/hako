import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestDb } from "../testing/index.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const at = Date.parse("2026-01-01T00:00:00.000Z");

function insertItem(
  sql: ReturnType<typeof createTestDb>["db"]["$client"],
  id: string,
  title: string,
  schema: "0003" | "latest" = "latest",
) {
  const owner = schema === "latest" ? "user_id, " : "";
  const creator = schema === "latest" ? "created_by" : "source";
  sql
    .prepare(
      `INSERT INTO items (${owner}id, url, url_normalized, title, type, status, ${creator}, created_at, updated_at)
       VALUES (${owner ? "'user-owner@example.com', " : ""}?, ?, ?, ?, 'article', 'inbox', 'user', ?, ?)`,
    )
    .run(id, `https://a.com/${id}`, `https://a.com/${id}`, title, at, at);
}

function count(sql: ReturnType<typeof createTestDb>["db"]["$client"], query: string): unknown {
  return sql.prepare(query).get();
}

describe("search migration", () => {
  it("indexes items saved before it", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0003_ingestion"));
    insertItem(db.$client, "i1", "Older item", "0003");

    insertTestUser(db);
    runMigrations(db);

    expect(
      count(db.$client, "SELECT item_id FROM items_fts WHERE items_fts MATCH 'older'"),
    ).toEqual({ item_id: "i1" });
  });

  it("keeps items_fts in sync when items are inserted, updated and deleted", () => {
    const { db } = createTestDb();
    insertTestUser(db);
    const sql = db.$client;
    insertItem(sql, "i1", "First title");

    sql.prepare("UPDATE items SET title = 'Renamed' WHERE id = 'i1'").run();
    const afterUpdate = sql
      .prepare("SELECT item_id FROM items_fts WHERE items_fts MATCH ?")
      .all("renamed OR first");
    sql.exec("DELETE FROM items");

    expect(afterUpdate).toEqual([{ item_id: "i1" }]);
    expect(count(sql, "SELECT count(*) AS n FROM items_fts")).toEqual({ n: 0 });
  });

  it("removes an item's chunks and their FTS rows when the item is deleted", () => {
    const { db } = createTestDb();
    insertTestUser(db);
    const sql = db.$client;
    insertItem(sql, "i1", "Item");
    sql
      .prepare("INSERT INTO chunks (item_id, position, text) VALUES ('i1', 0, 'write ahead log')")
      .run();

    sql.exec("DELETE FROM items");

    expect(count(sql, "SELECT count(*) AS n FROM chunks")).toEqual({ n: 0 });
    expect(
      count(sql, "SELECT count(*) AS n FROM chunks_fts WHERE chunks_fts MATCH 'write'"),
    ).toEqual({ n: 0 });
  });
});

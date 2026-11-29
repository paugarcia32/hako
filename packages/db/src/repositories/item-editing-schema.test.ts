import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

describe("item editing migration", () => {
  it("marks titles the user already edited as edited fields", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0011_fetch_strategies"));
    const insert = db.$client.prepare(
      `INSERT INTO items (id, url, url_normalized, title, title_source, type, status, source, fetch_status, created_at, updated_at)
       VALUES (?, ?, ?, 'T', ?, 'link', 'inbox', 'user', 'ok', 0, 0)`,
    );
    insert.run("edited", "https://a.example/", "https://a.example/", "user");
    insert.run("fetched", "https://b.example/", "https://b.example/", "extracted");

    insertTestUser(db);
    runMigrations(db);

    const store = createTestStore(db);
    expect(store.items.findById("edited")?.editedFields).toEqual(["title"]);
    expect(store.items.findById("fetched")?.editedFields).toEqual([]);
  });
});

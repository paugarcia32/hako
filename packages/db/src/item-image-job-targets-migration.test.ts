import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { createStore } from "./repositories/create-store.js";
import { insertTestUser } from "./testing/insert-test-user.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

describe("migration 0031 (item image job targets)", () => {
  it("gives queued image jobs their item as target, so trashing the item drops them", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      if (db.$client.open) closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0030_status_group_index"));
    db.$client
      .prepare(
        `INSERT INTO jobs (id, type, payload, status, max_attempts, run_at, created_at, updated_at)
         VALUES ('j1', 'store_item_image', '{"itemId":"i1","candidates":[]}', 'queued', 3, 0, 0, 0),
                ('j2', 'sweep_assets', '{}', 'queued', 3, 0, 0, 0)`,
      )
      .run();

    insertTestUser(db);
    runMigrations(db);

    const store = createStore(db, { kind: "all" });
    expect(store.jobs.findById("j1")?.target).toEqual({ kind: "item", id: "i1" });
    expect(store.jobs.findById("j2")?.target).toEqual({ kind: "none" });
    expect(store.jobs.deleteQueuedForItems(["i1"])).toBe(1);
    expect(store.jobs.findById("j2")).toBeDefined();
  });
});

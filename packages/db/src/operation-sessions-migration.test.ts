import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { insertTestUser } from "./testing/insert-test-user.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

const minute = 60_000;

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0031_item_image_job_targets"));
  const insert = db.$client.prepare(
    "INSERT INTO operations (id, actor, label, created_at) VALUES (?, ?, 'x', ?)",
  );
  for (const [id, actor, minutes] of [
    ["a", "apiKey:k1", 0],
    ["b", "apiKey:k1", 40],
    ["x", "apiKey:k2", 10],
    ["c", "apiKey:k1", 200],
  ] as const) {
    insert.run(id, actor, minutes * minute);
  }
  return db;
}

const sessions = (db: ReturnType<typeof openDb>) =>
  db.$client.prepare("SELECT id, session_id AS session FROM operations ORDER BY id").all();

describe("migration 0032 (operation sessions)", () => {
  it("names each operation's session with the default gap", () => {
    const db = setUp();

    insertTestUser(db);
    runMigrations(db);

    expect(sessions(db)).toEqual([
      { id: "a", session: "a" },
      { id: "b", session: "b" },
      { id: "c", session: "c" },
      { id: "x", session: "x" },
    ]);
  });

  it("uses the gap the user set", () => {
    const db = setUp();
    db.$client
      .prepare(
        "INSERT INTO app_settings (key, value, updated_at) VALUES ('agentHistory.sessionGapMinutes', '60', 0)",
      )
      .run();

    insertTestUser(db);
    runMigrations(db);

    expect(sessions(db)).toEqual([
      { id: "a", session: "a" },
      { id: "b", session: "a" },
      { id: "c", session: "c" },
      { id: "x", session: "x" },
    ]);
  });
});

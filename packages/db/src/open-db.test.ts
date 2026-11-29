import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { createTestDb } from "./testing/index.js";

describe("openDb", () => {
  it("creates the database file with WAL, foreign keys, a busy timeout and a 256 MB cache", () => {
    const { db, path } = createTestDb();

    expect(existsSync(path)).toBe(true);
    expect(db.$client.pragma("journal_mode", { simple: true })).toBe("wal");
    expect(db.$client.pragma("foreign_keys", { simple: true })).toBe(1);
    expect(db.$client.pragma("busy_timeout", { simple: true })).toBe(5000);
    expect(db.$client.pragma("cache_size", { simple: true })).toBe(-256 * 1024);
  });

  it("takes the cache size it is given", () => {
    const { path } = createTestDb();

    const db = openDb(path, { cacheMb: 32 });
    const cacheSize = db.$client.pragma("cache_size", { simple: true });
    closeDb(db);

    expect(cacheSize).toBe(-32 * 1024);
  });
});

describe("runMigrations", () => {
  it("records the applied migrations", () => {
    const { db } = createTestDb();

    const rows = db.$client.prepare("SELECT hash FROM __drizzle_migrations").all();
    expect(rows.length).toBeGreaterThan(0);
  });

  it("is idempotent across restarts", () => {
    const { db, path } = createTestDb();
    const count = "SELECT count(*) AS n FROM __drizzle_migrations";
    const before = db.$client.prepare(count).get();
    closeDb(db);

    const reopened = openDb(path);
    runMigrations(reopened);
    const after = reopened.$client.prepare(count).get();
    closeDb(reopened);

    expect(after).toEqual(before);
  });

  it("fails when a row points at a parent that does not exist", () => {
    const { db } = createTestDb();
    db.$client.pragma("foreign_keys = OFF");
    db.$client
      .prepare("INSERT INTO item_tags (item_id, tag_id, created_at) VALUES ('missing', 'gone', 0)")
      .run();

    expect(() => runMigrations(db)).toThrow(/item_tags → (items|tags)/);
  });
});

describe("auth tables", () => {
  it("live in the same database", () => {
    const { db } = createTestDb();

    const rows = db.$client
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all();

    expect(rows).toEqual(
      expect.arrayContaining(
        ["account", "apikey", "rate_limit", "session", "user", "verification"].map((name) => ({
          name,
        })),
      ),
    );
  });
});

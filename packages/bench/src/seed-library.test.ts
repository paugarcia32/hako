import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeDb, openDb, runMigrations } from "@hako/db";
import { describe, expect, it, onTestFinished } from "vitest";
import { libraryProfiles } from "./library-profiles.js";
import { seedLibrary } from "./seed-library.js";

function seededDb(seed = 1) {
  const dir = mkdtempSync(join(tmpdir(), "hako-bench-test-"));
  const db = openDb(join(dir, "hako.db"));
  runMigrations(db);
  seedLibrary(db, libraryProfiles.tiny, { userId: "bench-user", seed });
  onTestFinished(() => {
    closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  return db;
}

function count(db: ReturnType<typeof seededDb>, sql: string): number {
  return (db.$client.prepare(`SELECT count(*) AS n FROM ${sql}`).get() as { n: number }).n;
}

describe("seedLibrary", () => {
  it("fills every table the app reads, within the schema's constraints", () => {
    const db = seededDb();

    expect(count(db, "items")).toBe(libraryProfiles.tiny.items);
    for (const table of [
      "item_content",
      "chunks",
      "notes",
      "item_tags",
      "operations",
      "activity_log",
      "deletions",
      "feed_entries",
      "assets",
    ]) {
      expect(count(db, table), table).toBeGreaterThan(0);
    }
    expect(count(db, "items WHERE deleted_at IS NOT NULL")).toBeGreaterThan(0);
    expect(count(db, "jobs WHERE status = 'done'")).toBeGreaterThan(0);
    expect(count(db, "jobs WHERE status = 'failed'")).toBeGreaterThan(0);
    expect(db.$client.pragma("foreign_key_check")).toEqual([]);
  });

  it("builds the same library from the same seed", () => {
    const ids = (seed: number) =>
      seededDb(seed).$client.prepare("SELECT id, title FROM items ORDER BY id").all();

    expect(ids(1)).toEqual(ids(1));
    expect(ids(1)).not.toEqual(ids(2));
  });
});

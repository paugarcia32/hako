import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";
import type { TestDb } from "../models/test-db.js";
import { closeDb, openDb, runMigrations } from "../open-db.js";

export function createTestDb(): TestDb {
  const dir = mkdtempSync(join(tmpdir(), "hako-test-"));
  const path = join(dir, "hako.db");
  const db = openDb(path);
  runMigrations(db);

  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });

  return { db, path };
}

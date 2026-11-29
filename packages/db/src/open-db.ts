import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { Db } from "./models/db.js";
import type { ForeignKeyViolation } from "./models/foreign-key-violation.js";
import type { OpenDbOptions } from "./models/open-db-options.js";
import * as schema from "./schema/index.js";

// Relative to this module so it resolves from both src/ and dist/.
export const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

// The FTS index of a 100k-item library is ~180 MB; merging it with less cache stalls saves.
export const defaultCacheMb = 256;

export function openDb(path: string, { cacheMb = defaultCacheMb }: OpenDbOptions = {}): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });

  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("synchronous = NORMAL");
  sqlite.pragma(`cache_size = -${cacheMb * 1024}`);

  return drizzle({ client: sqlite, schema });
}

// SQLite ignores this pragma inside a transaction, and the migrator runs each migration in one.
export function runMigrations(db: Db, folder: string = migrationsFolder): void {
  db.$client.pragma("foreign_keys = OFF");
  try {
    migrate(db, { migrationsFolder: folder });
  } finally {
    db.$client.pragma("foreign_keys = ON");
  }
  assertForeignKeys(db);
  db.$client.pragma("optimize = 0x10002");
}

export function optimizeDb(db: Db): void {
  db.$client.pragma("optimize");
}

function assertForeignKeys(db: Db): void {
  const violations = db.$client.pragma("foreign_key_check") as ForeignKeyViolation[];
  if (violations.length === 0) return;
  const tables = [...new Set(violations.map((v) => `${v.table} → ${v.parent}`))].join(", ");
  throw new Error(`Foreign key violations after migrating: ${tables}`);
}

export function closeDb(db: Db): void {
  optimizeDb(db);
  db.$client.close();
}

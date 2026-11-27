import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { Db } from "./models/db.js";
import type { ForeignKeyViolation } from "./models/foreign-key-violation.js";
import * as schema from "./schema/index.js";

// Relative to this module so it resolves from both src/ and dist/.
export const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

export function openDb(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });

  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("synchronous = NORMAL");

  return drizzle({ client: sqlite, schema });
}

// Migrations may rebuild a table (drop and rename), which needs foreign keys off. SQLite ignores
// the pragma inside a transaction, and the migrator runs each migration in one, so it is set here.
export function runMigrations(db: Db, folder: string = migrationsFolder): void {
  db.$client.pragma("foreign_keys = OFF");
  try {
    migrate(db, { migrationsFolder: folder });
  } finally {
    db.$client.pragma("foreign_keys = ON");
  }
  assertForeignKeys(db);
  // SQLite keeps no statistics by itself, and without them the planner guesses: it took
  // "deleted_at IS NULL" (almost every row) for a selective filter. 0x10002 analyzes every table
  // that needs it, so a new index gets its numbers before the first query.
  db.$client.pragma("optimize = 0x10002");
}

// Refreshes the planner's statistics where they are stale; cheap when nothing changed. Run
// periodically by a long-lived process and before closing.
export function optimizeDb(db: Db): void {
  db.$client.pragma("optimize");
}

// With foreign keys off, rows copied by a rebuild are not checked, so a dangling reference would
// otherwise go unnoticed until a later write trips over it.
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

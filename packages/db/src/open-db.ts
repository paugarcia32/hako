import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import type { Db } from "./models/db.js";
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
}

export function closeDb(db: Db): void {
  db.$client.close();
}

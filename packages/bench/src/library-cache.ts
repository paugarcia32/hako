import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { closeDb, migrationsFolder, openDb, runMigrations } from "@hako/db";
import type { LibraryProfile } from "./models/library-profile.js";
import type { MigrationJournal } from "./models/migration-journal.js";
import { seedLibraries } from "./seed-library.js";

// Bump when seedLibrary changes what it writes, so cached libraries are built again.
const seedVersion = 2;

export const benchDir = fileURLToPath(new URL("../../../.bench/", import.meta.url));

function lastMigrationTag(): string {
  const journal: MigrationJournal = JSON.parse(
    readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8"),
  );
  return journal.entries.at(-1)?.tag ?? "none";
}

export function libraryPath(profile: LibraryProfile): string {
  return join(benchDir, `${profile.name}-s${seedVersion}-${lastMigrationTag()}.db`);
}

function removeDbFiles(path: string): void {
  for (const suffix of ["", "-wal", "-shm"]) rmSync(`${path}${suffix}`, { force: true });
}

export function ensureLibrary(profile: LibraryProfile): string {
  const path = libraryPath(profile);
  if (existsSync(path)) return path;

  mkdirSync(benchDir, { recursive: true });
  for (const file of readdirSync(benchDir)) {
    if (file.startsWith(`${profile.name}-`)) rmSync(join(benchDir, file), { force: true });
  }
  const building = `${path}.building`;
  removeDbFiles(building);
  const startedAt = performance.now();
  process.stderr.write(`Building the ${profile.name} bench library (${profile.items} items)…\n`);
  const db = openDb(building);
  // Build-time only, the file comes out the same: a bigger cache keeps bulk FTS inserts in memory.
  db.$client.pragma("cache_size = -1048576");
  db.$client.pragma("synchronous = OFF");
  runMigrations(db);
  seedLibraries(db, profile, (message) => {
    process.stderr.write(`  ${message} (${((performance.now() - startedAt) / 1000).toFixed(0)} s)
`);
  });
  closeDb(db);
  renameSync(building, path);
  removeDbFiles(building);
  process.stderr.write(
    `Built ${path} in ${((performance.now() - startedAt) / 1000).toFixed(0)} s\n`,
  );
  return path;
}

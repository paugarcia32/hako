import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeDb, createStore, openDb } from "@hako/db";
import { ensureLibrary } from "./library-cache.js";
import { type LibraryProfileName, libraryProfiles } from "./library-profiles.js";
import type { BenchLibrary } from "./models/bench-library.js";
import type { LibraryProfile } from "./models/library-profile.js";
import { benchUserId } from "./seed-library.js";

function isProfileName(name: string): name is LibraryProfileName {
  return name in libraryProfiles;
}

export function benchProfile(): LibraryProfile {
  const name = process.env.HAKO_BENCH_PROFILE ?? "default";
  if (!isProfileName(name)) {
    throw new Error(
      `Unknown HAKO_BENCH_PROFILE "${name}": use ${Object.keys(libraryProfiles).join(", ")}`,
    );
  }
  return libraryProfiles[name];
}

function open(path: string, profile: LibraryProfile, tempDir?: string): BenchLibrary {
  const db = openDb(path);
  const cacheKb = Number(process.env.HAKO_BENCH_CACHE_KB);
  if (cacheKb > 0) db.$client.pragma(`cache_size = -${cacheKb}`);
  const library: BenchLibrary = {
    db,
    store: createStore(db, { kind: "user", userId: benchUserId }),
    profile,
    path,
  };
  if (tempDir) library.tempDir = tempDir;
  return library;
}

// Read-only by agreement: benches that write use `copyLibrary`.
export function openLibrary(profile: LibraryProfile = benchProfile()): BenchLibrary {
  return open(ensureLibrary(profile), profile);
}

export function copyLibrary(profile: LibraryProfile = benchProfile()): BenchLibrary {
  const dir = mkdtempSync(join(tmpdir(), "hako-bench-"));
  const path = join(dir, "hako.db");
  copyFileSync(ensureLibrary(profile), path);
  return open(path, profile, dir);
}

export function closeLibrary(library: BenchLibrary): void {
  closeDb(library.db);
  if (library.tempDir) rmSync(library.tempDir, { recursive: true, force: true });
}

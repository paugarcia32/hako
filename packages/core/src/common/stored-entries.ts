import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type { StoredEntry } from "./models/stored-entry.js";

// A file left without its row is only removed after this long, so a write that has not
// committed its row yet is never taken for an orphan.
export const orphanGraceMs = 60 * 60 * 1000;

export function isMissing(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "ENOENT";
}

export function idOfStored(name: string): string {
  return name.endsWith(".tmp") ? name.slice(0, -".tmp".length) : name;
}

export async function listStoredEntries(
  root: string,
  kind: "file" | "directory",
): Promise<StoredEntry[]> {
  let names: string[];
  try {
    names = (await readdir(root, { withFileTypes: true }))
      .filter((entry) => (kind === "file" ? entry.isFile() : entry.isDirectory()))
      .map((entry) => entry.name);
  } catch (err) {
    if (isMissing(err)) return [];
    throw err;
  }
  return Promise.all(
    names.map(async (name) => ({ name, modifiedAt: (await stat(join(root, name))).mtime })),
  );
}

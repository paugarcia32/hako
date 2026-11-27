import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isMissing, listStoredEntries } from "../common/stored-entries.js";
import { ValidationError } from "../errors.js";
import type { ImportFileStore } from "./models/import-file-store.js";

// Import ids are generated UUIDs; anything else never reaches the disk.
const importIdPattern = /^[A-Za-z0-9-]{1,64}$/;

export function createImportFileStore(dataDir: string): ImportFileStore {
  const root = join(dataDir, "imports");
  const pathOf = (importId: string) => {
    if (!importIdPattern.test(importId)) {
      throw new ValidationError("invalid_import_id", "Not an import id", { importId });
    }
    return join(root, importId);
  };

  return {
    async write(importId, bytes) {
      const path = pathOf(importId);
      await mkdir(root, { recursive: true });
      await writeFile(`${path}.tmp`, bytes);
      await rename(`${path}.tmp`, path);
    },

    async read(importId) {
      try {
        return await readFile(pathOf(importId));
      } catch (err) {
        if (isMissing(err)) return undefined;
        throw err;
      }
    },

    async remove(importId) {
      const path = pathOf(importId);
      await rm(path, { force: true });
      await rm(`${path}.tmp`, { force: true });
    },

    list() {
      return listStoredEntries(root, "file");
    },
  };
}

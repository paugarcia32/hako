import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { finished } from "node:stream/promises";
import { ValidationError } from "../errors.js";
import type { ExportFileStore } from "./models/export-file-store.js";

// Export ids are generated UUIDs; anything else never reaches the disk.
const exportIdPattern = /^[A-Za-z0-9-]{1,64}$/;

function isMissing(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "ENOENT";
}

export function createExportFileStore(dataDir: string): ExportFileStore {
  const root = join(dataDir, "exports");
  const pathOf = (exportId: string) => {
    if (!exportIdPattern.test(exportId)) {
      throw new ValidationError("invalid_export_id", "Not an export id", { exportId });
    }
    return join(root, exportId);
  };

  return {
    async create(exportId) {
      const path = pathOf(exportId);
      const tmp = `${path}.tmp`;
      await mkdir(root, { recursive: true });
      const writable = createWriteStream(tmp);
      return {
        writable,
        write(chunk) {
          return new Promise((resolve, reject) => {
            writable.write(chunk, (err) => (err ? reject(err) : resolve()));
          });
        },
        async commit() {
          if (!writable.writableEnded) writable.end();
          await finished(writable);
          await rename(tmp, path);
          return (await stat(path)).size;
        },
        async discard() {
          writable.destroy();
          await rm(tmp, { force: true });
        },
      };
    },

    async open(exportId) {
      const path = pathOf(exportId);
      try {
        await stat(path);
      } catch (err) {
        if (isMissing(err)) return undefined;
        throw err;
      }
      return createReadStream(path);
    },

    async remove(exportId) {
      await rm(pathOf(exportId), { force: true });
    },
  };
}

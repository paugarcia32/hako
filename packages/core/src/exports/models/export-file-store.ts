import type { Readable } from "node:stream";
import type { StoredEntry } from "../../common/models/stored-entry.js";
import type { ExportFileWriter } from "./export-file-writer.js";

export type ExportFileStore = {
  create(exportId: string): Promise<ExportFileWriter>;
  open(exportId: string): Promise<Readable | undefined>;
  // Also removes a `.tmp` left by a write that never finished.
  remove(exportId: string): Promise<void>;
  list(): Promise<StoredEntry[]>;
};

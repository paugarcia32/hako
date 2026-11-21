import type { Readable } from "node:stream";
import type { ExportFileWriter } from "./export-file-writer.js";

export type ExportFileStore = {
  create(exportId: string): Promise<ExportFileWriter>;
  open(exportId: string): Promise<Readable | undefined>;
  remove(exportId: string): Promise<void>;
};

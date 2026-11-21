import type { ImportEntryRecord } from "@hako/db";
import type { ImportFolderView } from "./import-folder-view.js";
import type { ImportView } from "./import-view.js";

export type ImportDetailView = ImportView & {
  folders: ImportFolderView[];
  sample: ImportEntryRecord[];
};

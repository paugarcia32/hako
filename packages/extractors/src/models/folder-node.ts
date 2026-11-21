import type { ExportEntry } from "./export-entry.js";

export type FolderNode = {
  entries: ExportEntry[];
  children: Map<string, FolderNode>;
};

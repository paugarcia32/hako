import type { ImportOptionsRecord } from "@hako/db";
import type { EntryPlacement } from "./models/entry-placement.js";

export function placeEntry(folders: string[], options: ImportOptionsRecord): EntryPlacement {
  if (options.folders === "ignore") return { folderTags: [] };
  if (options.projectId || options.folders === "tags") return { folderTags: folders };
  const [top, ...rest] = folders;
  return top ? { projectName: top, folderTags: rest } : { folderTags: [] };
}

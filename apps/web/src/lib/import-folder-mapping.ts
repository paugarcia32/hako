import type { ImportFolder, ImportOptions } from "@hako/schemas";
import type { ImportFolderMapping, ImportFolderTarget } from "../models/import-folder-mapping.js";

// The spelling the server gives tags.
function tagName(name: string): string {
  return name.trim().replace(/\s+/gu, " ");
}

function tag(name: string): ImportFolderTarget {
  return { kind: "tag", name: tagName(name), existingProject: false };
}

export function countImportFolders(folders: ImportFolder[]): number {
  return folders.reduce((total, folder) => total + 1 + countImportFolders(folder.children), 0);
}

type Path = { names: string[]; existingProject: boolean };

function flatten(folders: ImportFolder[], parents: string[] = []): Path[] {
  return folders.flatMap((folder) => {
    const names = [...parents, folder.name];
    const own = { names, existingProject: parents.length === 0 && folder.existingProject === true };
    return [own, ...flatten(folder.children, names)];
  });
}

// Mirrors the server: `projects` makes the top-level folder a project and the rest tags, `tags`
// makes every folder of the path a tag, `ignore` keeps none.
export function importFolderMappings(
  folders: ImportFolder[],
  mode: ImportOptions["folders"],
  limit: number,
): ImportFolderMapping[] {
  return flatten(folders)
    .slice(0, limit)
    .map(({ names, existingProject }): ImportFolderMapping => {
      const from = names.join(" / ");
      if (mode === "ignore") return { from, targets: [] };
      if (mode === "tags") return { from, targets: names.map(tag) };
      const [top = "", ...rest] = names;
      const project: ImportFolderTarget = { kind: "project", name: tagName(top), existingProject };
      return { from, targets: [project, ...rest.map(tag)] };
    });
}

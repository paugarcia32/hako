import type { ImportEntryRecord, ImportFolderCount, ImportPreview } from "@hako/db";
import type { ParsedEntry } from "@hako/extractors";
import { importTopTags } from "./import-limits.js";

function addToTree(tree: ImportFolderCount[], path: string[]): void {
  let level = tree;
  for (const name of path) {
    let node = level.find((folder) => folder.name === name);
    if (!node) {
      node = { name, count: 0, children: [] };
      level.push(node);
    }
    node.count += 1;
    level = node.children;
  }
}

export function buildImportPreview(
  parsed: ParsedEntry[],
  entries: ImportEntryRecord[],
): ImportPreview {
  const counts = {
    total: entries.length,
    new: 0,
    existing: 0,
    trashed: 0,
    invalid: 0,
    duplicateInFile: 0,
  };
  const dropped = { favorites: 0, highlights: 0, private: 0 };
  const folders: ImportFolderCount[] = [];
  const tags = new Map<string, number>();

  for (const entry of entries) {
    if (entry.outcome === "invalid") counts.invalid += 1;
    else if (entry.errorCode === "duplicate_in_file") counts.duplicateInFile += 1;
    else if (entry.match) counts[entry.match] += 1;
    if (entry.outcome !== "pending") continue;
    addToTree(folders, entry.folders);
    for (const tag of entry.tags) tags.set(tag, (tags.get(tag) ?? 0) + 1);
  }
  for (const entry of parsed) {
    if (entry.dropped.favorite) dropped.favorites += 1;
    if (entry.dropped.private) dropped.private += 1;
    dropped.highlights += entry.dropped.highlights ?? 0;
  }
  const topTags = [...tags]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, importTopTags)
    .map(([name, count]) => ({ name, count }));
  return { counts, dropped, folders, topTags };
}

import type { ImportDetail, ImportOptions, ImportPreviewCounts } from "@hako/schemas";
import { formatBytes, formatCount } from "@hako/ui/format";
import { countImportFolders } from "./import-folder-mapping.js";
import { importFormatLabel, plural } from "./import-text.js";

// "1,241 links in 38 folders".
export function importLinksText(
  detail: Pick<ImportDetail, "counts" | "folders">,
): string | undefined {
  if (!detail.counts) return undefined;
  const links = plural(detail.counts.total, "link", "links");
  const folders = countImportFolders(detail.folders);
  return folders > 0 ? `${links} in ${plural(folders, "folder", "folders")}` : links;
}

// "412 KB · Firefox format · 1,241 links in 38 folders · 37 already in Hako", only the parts known.
export function importFileLine(
  detail: Pick<ImportDetail, "format" | "csvProfile" | "counts" | "folders">,
  size: number | undefined,
): string {
  const { counts } = detail;
  const parts = [
    size !== undefined && formatBytes(size),
    importFormatLabel(detail),
    importLinksText(detail),
    counts && counts.existing > 0 && `${formatCount(counts.existing)} already in Hako`,
  ];
  return parts.filter((part) => typeof part === "string").join(" · ");
}

export function folderModeDescription(mode: ImportOptions["folders"], targeted: boolean): string {
  if (mode === "ignore") return "The folders of the file are left out.";
  if (mode === "tags") {
    return "Every folder of the path becomes a tag, so a link in Homelab / Storage gets both.";
  }
  return targeted
    ? "Folders become tags, because every item goes to one project."
    : "Top-level folders become projects, subfolders become tags.";
}

export function statusDescription(status: ImportOptions["defaultStatus"], count: number): string {
  if (status === "archived") {
    return `Archive keeps ${plural(count, "old bookmark", "old bookmarks")} out of your Inbox. They are still in All and in search.`;
  }
  if (status === "read") {
    return "Items the file doesn't mark as archived are saved as read, out of your Inbox.";
  }
  return "Items go to your Inbox to triage, unless the file marks them as read or archived.";
}

export function duplicatesDescription(
  existing: number,
  duplicates: ImportOptions["duplicates"],
): string {
  const saved = `${plural(existing, "link is", "links are")} already saved.`;
  if (duplicates === "merge") {
    return `${saved} Merging adds the file's tags to them, and its project and note when they have none.`;
  }
  return `${saved} Skipping keeps your notes and tags on them as they are.`;
}

export function fetchDescription(fetch: boolean): string {
  return fetch
    ? "In the background, a few at a time, so your new saves go first."
    : "Items keep the title from the file. You can fetch each one later.";
}

// "1,204 new items · 37 skipped".
export function importSummaryText(
  counts: ImportPreviewCounts,
  duplicates: ImportOptions["duplicates"],
): string {
  const parts = [
    plural(counts.new + counts.trashed, "new item", "new items"),
    counts.existing > 0 &&
      `${formatCount(counts.existing)} ${duplicates === "merge" ? "merged" : "skipped"}`,
    counts.invalid > 0 && `${formatCount(counts.invalid)} invalid`,
  ];
  return parts.filter((part) => typeof part === "string").join(" · ");
}

export function importStartLabel(count: number): string {
  return `Import ${plural(count, "bookmark", "bookmarks")}`;
}

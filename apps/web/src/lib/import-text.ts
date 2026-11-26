import type {
  CsvProfile,
  ImportDetail,
  ImportOptions,
  ImportPreviewCounts,
  ImportResults,
  ImportSummary,
} from "@hako/schemas";
import { formatCount } from "./format.js";
import { jobErrorText, jobStepText } from "./job-messages.js";

const csvProfileLabels: Record<CsvProfile, string> = {
  generic: "CSV",
  raindrop: "Raindrop",
  pocket: "Pocket",
  instapaper: "Instapaper",
  readwise: "Readwise Reader",
};

const importErrorTexts: Record<string, string> = {
  import_unrecognized:
    "This file isn't a bookmarks export Hako can read. Try the HTML or CSV export of your browser or app.",
  import_empty: "The file has no bookmarks in it.",
  import_too_many_entries:
    "The file has more than 50,000 bookmarks. Split it and import the parts.",
  import_not_ready: "The file is still being read. Try again in a moment.",
};

const entryReasonTexts: Record<string, string> = {
  url_invalid: "Not a valid web address",
  duplicate_in_file: "Repeated in the file",
  exists: "Already in Hako",
};

const readFailed = "Hako couldn't read this file";

export function plural(count: number, one: string, many: string): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}

export function importFormatLabel({
  format,
  csvProfile,
}: Pick<ImportSummary, "format" | "csvProfile">): string {
  if (format === "netscape") return "Netscape HTML";
  if (format === "pinboard") return "Pinboard JSON";
  if (format === "urls") return "URL list";
  return csvProfileLabels[csvProfile ?? "generic"];
}

const csvProfileTitles: Record<CsvProfile, string> = {
  generic: "CSV file",
  raindrop: "Raindrop.io",
  pocket: "Pocket",
  instapaper: "Instapaper",
  readwise: "Readwise Reader",
};

// The name of an import in the history: where its file came from.
export function importTitle({
  format,
  csvProfile,
}: Pick<ImportSummary, "format" | "csvProfile">): string {
  if (format === "netscape") return "Browser bookmarks";
  if (format === "pinboard") return "Pinboard";
  if (format === "urls") return "List of URLs";
  return csvProfileTitles[csvProfile ?? "generic"];
}

export function importErrorText(code: string, details?: unknown): string | undefined {
  if (code === "file_too_large") return fileTooLargeText(details);
  return importErrorTexts[code];
}

function fileTooLargeText(details: unknown): string {
  const maxBytes =
    typeof details === "object" && details !== null && "maxBytes" in details
      ? details.maxBytes
      : undefined;
  if (typeof maxBytes !== "number") return "The file is larger than Hako accepts";
  return `The file is larger than ${Math.round(maxBytes / (1024 * 1024))} MB, the limit`;
}

export function importFailureText(code: string | undefined): string {
  return (code && importErrorText(code)) ?? readFailed;
}

// Why an entry was left out or failed: its own codes first, then the fetch errors of jobs.
export function entryReasonText(code: string | undefined): string {
  if (!code) return "No reason given";
  return entryReasonTexts[code] ?? jobErrorText({ code }).line;
}

export function previewCountLines(counts: ImportPreviewCounts): string[] {
  const lines: [number, string][] = [
    [counts.new, "new"],
    [counts.existing, "already in Hako"],
    [counts.trashed, "in the trash (will be restored)"],
    [counts.invalid, "invalid"],
    [counts.duplicateInFile, "repeated in the file"],
  ];
  return lines.filter(([count]) => count > 0).map(([count, text]) => `${count} ${text}`);
}

export function droppedText(dropped: ImportDetail["dropped"]): string | undefined {
  const parts = [
    dropped.favorites > 0 && plural(dropped.favorites, "favorite", "favorites"),
    dropped.highlights > 0 && plural(dropped.highlights, "highlight", "highlights"),
    dropped.private > 0 && plural(dropped.private, "private flag", "private flags"),
  ].filter((part) => part !== false);
  if (parts.length === 0) return undefined;
  return `${parts.join(" · ")} — Hako has no place for them yet`;
}

// Merge also touches the items already in Hako; the ones in the trash are restored either way.
export function importItemCount(
  counts: ImportPreviewCounts,
  duplicates: ImportOptions["duplicates"],
): number {
  return counts.new + counts.trashed + (duplicates === "merge" ? counts.existing : 0);
}

export function importStatusLine(summary: ImportSummary): string {
  const { done, total, step } = summary.progress ?? {};
  switch (summary.status) {
    case "reading":
      return `Reading file… ${step ? jobStepText(step) : ""}`.trim();
    case "ready":
      return "Ready to import";
    case "running":
      return done !== undefined && total ? `Importing · ${done} / ${total}` : "Importing…";
    case "done":
      return "Done";
    case "failed":
      return importFailureText(summary.errorCode);
    case "cancelled":
      return "Cancelled";
  }
}

export function importProgress(summary: ImportSummary): number | undefined {
  const { done, total } = summary.progress ?? {};
  return done !== undefined && total ? done / total : undefined;
}

export function fetchProgressText(fetch: NonNullable<ImportSummary["fetch"]>): string {
  const text = `Fetching pages · ${fetch.done} / ${fetch.total}`;
  return fetch.failed > 0 ? `${text} · ${fetch.failed} failed` : text;
}

export function resultLines(results: ImportResults): string[] {
  const lines: [number, string][] = [
    [results.created, "added"],
    [results.merged, "merged"],
    [results.restored, "restored from the trash"],
    [results.skipped, "skipped"],
    [results.invalid, "invalid"],
    [results.failed, "failed"],
  ];
  return lines.filter(([count]) => count > 0).map(([count, text]) => `${count} ${text}`);
}

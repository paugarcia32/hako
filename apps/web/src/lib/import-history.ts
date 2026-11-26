import type { ImportDetail, ImportSummary } from "@hako/schemas";
import type { ImportStat } from "../models/import-stat.js";
import type { ImportStep } from "../models/import-step.js";
import { formatCount, formatDate, formatDateTime, formatElapsed } from "./format.js";
import { importLinksText } from "./import-step-text.js";
import { plural } from "./import-text.js";

export function importItemsQuery(id: string): string {
  return `import:${id}`;
}

export function importFailedItemsQuery(id: string): string {
  return `${importItemsQuery(id)} is:failed`;
}

const waitingStatuses: ImportSummary["status"][] = ["reading", "ready"];

const newestFirst = (a: ImportSummary, b: ImportSummary) => b.createdAt.localeCompare(a.createdAt);

// Imports still being prepared belong to the New import tab, and ones dropped before they started
// left nothing behind, so neither is history.
export function importHistory(imports: ImportSummary[]): ImportSummary[] {
  return imports
    .filter((entry) => !waitingStatuses.includes(entry.status))
    .filter((entry) => entry.status !== "cancelled" || entry.startedAt !== undefined)
    .sort(newestFirst);
}

export function waitingImport(imports: ImportSummary[]): ImportSummary | undefined {
  return imports.filter((entry) => waitingStatuses.includes(entry.status)).sort(newestFirst)[0];
}

// Importing, or done with the fetches of its items still running.
export function isImportActive(summary: ImportSummary): boolean {
  return (
    summary.status === "running" || (summary.status === "done" && (summary.fetch?.active ?? 0) > 0)
  );
}

// "started today 14:02", "started Nov 12 09:30".
export function importStartedText(summary: ImportSummary, now: Date = new Date()): string {
  const when = formatDateTime(summary.startedAt ?? summary.createdAt, now);
  return `started ${when.replace(/^(Today|Yesterday)/, (word) => word.toLowerCase())}`;
}

// "Oct 3, 2026 · took 41 min".
export function importFinishedText(summary: ImportSummary): string {
  const start = summary.startedAt ?? summary.createdAt;
  const date = formatDate(start);
  if (!summary.finishedAt) return date;
  const elapsed = new Date(summary.finishedAt).getTime() - new Date(start).getTime();
  return `${date} · took ${formatElapsed(Math.max(0, elapsed))}`;
}

export function importStats(summary: ImportSummary): ImportStat[] {
  const results = summary.results;
  const failed = summary.fetch?.failed ?? 0;
  const merged = results?.merged ?? 0;
  return [
    {
      label: "Imported",
      value: formatCount((results?.created ?? 0) + (results?.restored ?? 0)),
      danger: false,
    },
    merged > 0
      ? { label: "Duplicates merged", value: formatCount(merged), danger: false }
      : { label: "Duplicates skipped", value: formatCount(results?.skipped ?? 0), danger: false },
    { label: "Fetched", value: formatCount(summary.fetch?.done ?? 0), danger: false },
    { label: "Failed to fetch", value: formatCount(failed), danger: failed > 0 },
  ];
}

function addedDetail(summary: ImportSummary): string {
  const results = summary.results;
  if (!results) return "";
  return [
    results.merged > 0 && `${formatCount(results.merged)} merged`,
    results.skipped > 0 && `${plural(results.skipped, "duplicate", "duplicates")} skipped`,
    results.invalid > 0 && `${formatCount(results.invalid)} invalid`,
  ]
    .filter((part) => typeof part === "string")
    .join(" · ");
}

function fetchStep(detail: ImportDetail): ImportStep | undefined {
  if (detail.options?.fetch === false) return undefined;
  const title = "Fetching content";
  if (detail.status === "running") {
    return { key: "fetch", state: "waiting", title, detail: "starts once the items are added" };
  }
  const fetch = detail.fetch;
  if (!fetch || fetch.total === 0) return undefined;
  const processed = fetch.done + fetch.failed;
  return {
    key: "fetch",
    state: fetch.active > 0 ? "active" : "done",
    title,
    detail: `${formatCount(processed)} of ${formatCount(fetch.total)}`,
    progress: processed / fetch.total,
    ...(fetch.failed > 0 && { failedText: `${formatCount(fetch.failed)} failed so far` }),
  };
}

function took(from: string | undefined, until: string | undefined): { duration?: string } {
  if (!from || !until) return {};
  return { duration: formatElapsed(Math.max(0, Date.parse(until) - Date.parse(from))) };
}

export function importSteps(detail: ImportDetail): ImportStep[] {
  const read: ImportStep = {
    key: "read",
    state: "done",
    title: "Read the file",
    detail: importLinksText(detail) ?? "",
    ...took(detail.readStartedAt, detail.readFinishedAt),
  };
  const { done, total } = detail.progress ?? {};
  const add: ImportStep =
    detail.status === "running"
      ? {
          key: "add",
          state: "active",
          title: "Adding items",
          detail:
            done !== undefined && total ? `${formatCount(done)} of ${formatCount(total)}` : "",
          ...(done !== undefined && total ? { progress: done / total } : {}),
        }
      : {
          key: "add",
          state: "done",
          title: `Added ${plural((detail.results?.created ?? 0) + (detail.results?.restored ?? 0), "item", "items")}`,
          detail: addedDetail(detail),
          ...took(detail.startedAt, detail.finishedAt),
        };
  const fetch = fetchStep(detail);
  return fetch ? [read, add, fetch] : [read, add];
}

export function failedUrlsText(urls: string[]): string {
  return `${urls.join("\n")}\n`;
}

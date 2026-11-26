import type { ImportSummary } from "@hako/schemas";

const busyPollMs = 1000;
const fetchPollMs = 2000;

// Fast while the file is read or imported, slower while the fetches of its items run.
export function importPollInterval(summary: ImportSummary | undefined): number | false {
  if (!summary) return false;
  if (summary.status === "reading" || summary.status === "running") return busyPollMs;
  return (summary.fetch?.active ?? 0) > 0 ? fetchPollMs : false;
}

// The fastest interval any of the imports of the list needs.
export function importListPollInterval(summaries: ImportSummary[] | undefined): number | false {
  const intervals = (summaries ?? []).map(importPollInterval).filter((ms) => ms !== false);
  return intervals.length > 0 ? Math.min(...intervals) : false;
}

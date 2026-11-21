import type { ExportSummary } from "@hako/schemas";

const busyPollMs = 1000;

export function isExportBusy(status: ExportSummary["status"]): boolean {
  return status === "queued" || status === "running";
}

export function exportPollInterval(summary: ExportSummary | undefined): number | false {
  return summary && isExportBusy(summary.status) ? busyPollMs : false;
}

export function exportsPollInterval(exports: ExportSummary[] | undefined): number | false {
  return exports?.some((entry) => isExportBusy(entry.status)) ? busyPollMs : false;
}

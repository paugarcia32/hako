import type { ExportFormat, ExportScope, ExportSummary } from "@hako/schemas";
import { formatBytes } from "@hako/ui/format";

const formatLabels: Record<ExportFormat, string> = {
  html: "HTML",
  csv: "CSV",
  hako: "Hako archive",
};

export const exportFormatHints: Record<ExportFormat, string> = {
  html: "Browsers and most bookmark apps",
  csv: "Spreadsheets",
  hako: "Everything, with notes, page text and original files",
};

const exportErrorTexts: Record<string, string> = {
  export_expired: "This export was deleted after 7 days. Export again.",
  export_not_done: "The export isn't finished yet. Try again in a moment.",
  export_finished: "This export has already finished.",
};

const failedText = "The export failed";
const day = 24 * 60 * 60 * 1000;

export function exportFormatLabel(format: ExportFormat): string {
  return formatLabels[format];
}

export function exportErrorText(code: string): string | undefined {
  return exportErrorTexts[code];
}

export function exportScopeLabel(scope: ExportScope, projectName?: string): string {
  switch (scope.kind) {
    case "library":
      return "Whole library";
    case "project":
      return projectName ?? "One project";
    case "query":
      return `View: ${scope.query}`;
  }
}

export function exportStatusLine(summary: ExportSummary): string {
  const { done, total } = summary.progress ?? {};
  switch (summary.status) {
    case "queued":
      return "Waiting to start";
    case "running":
      return done !== undefined && total ? `Exporting · ${done} / ${total}` : "Exporting…";
    case "done":
      return "Ready";
    case "failed":
      return (summary.errorCode && exportErrorText(summary.errorCode)) ?? failedText;
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Deleted after 7 days";
  }
}

export function exportProgress(summary: ExportSummary): number | undefined {
  const { done, total } = summary.progress ?? {};
  return done !== undefined && total ? done / total : undefined;
}

export function exportExpiryText(expiresAt: string, now: Date = new Date()): string {
  const days = Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / day);
  if (days <= 0) return "Expires today";
  return days === 1 ? "Expires in 1 day" : `Expires in ${days} days`;
}

export function exportDetails(summary: ExportSummary): string[] {
  const items = summary.itemCount;
  return [
    exportFormatLabel(summary.format),
    exportScopeLabel(summary.scope, summary.projectName),
    summary.bytes !== undefined && formatBytes(summary.bytes),
    items !== undefined && `${items} ${items === 1 ? "item" : "items"}`,
  ].filter((part) => part !== false);
}

import type { ExportView } from "@hako/core/exports";
import type { ExportSummary } from "@hako/schemas";

export function toExportSummary(view: ExportView): ExportSummary {
  const { record } = view;
  const summary: ExportSummary = {
    id: record.id,
    format: record.format,
    scope: record.scope,
    status: record.status,
    filename: record.filename,
    createdAt: record.createdAt.toISOString(),
  };
  if (view.projectName) summary.projectName = view.projectName;
  if (record.bytes !== undefined) summary.bytes = record.bytes;
  if (record.itemCount !== undefined) summary.itemCount = record.itemCount;
  if (record.fileCount !== undefined) summary.fileCount = record.fileCount;
  if (view.progress) summary.progress = view.progress;
  if (record.errorCode) summary.errorCode = record.errorCode;
  if (record.finishedAt) summary.finishedAt = record.finishedAt.toISOString();
  if (record.expiresAt) summary.expiresAt = record.expiresAt.toISOString();
  return summary;
}

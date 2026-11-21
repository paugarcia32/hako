import type { ExportFormat, FileKind } from "@hako/db";
import { downloadName } from "../files/file-kinds.js";

const extensions: Record<ExportFormat, string> = { html: "html", csv: "csv", hako: "zip" };
export const exportContentTypes: Record<ExportFormat, string> = {
  html: "text/html; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  hako: "application/zip",
};
export function slug(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function exportFilename(format: ExportFormat, at: Date, label?: string): string {
  const day = at.toISOString().slice(0, 10);
  const suffix = label && slug(label) ? `-${slug(label)}` : "";
  return `hako-${day}${suffix}.${extensions[format]}`;
}

export function archiveFilePath(itemId: string, title: string, kind: FileKind): string {
  return `files/${itemId}/${downloadName(title, kind)}`;
}

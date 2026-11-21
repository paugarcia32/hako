import { stringify } from "csv-stringify/sync";
import type { ExportEntry } from "../models/export-entry.js";

export const csvColumns = ["url", "title", "note", "tags", "folder", "created", "status"] as const;

export function buildCsvHeader(): string {
  return stringify([csvColumns]);
}

export function buildCsvRows(entries: readonly ExportEntry[]): string {
  return stringify(
    entries.map((entry) => [
      entry.url,
      entry.title ?? "",
      entry.note ?? "",
      entry.tags.join(", "),
      entry.folders.join("/"),
      entry.createdAt.toISOString(),
      entry.status,
    ]),
  );
}

export function buildCsv(entries: readonly ExportEntry[]): string {
  return buildCsvHeader() + buildCsvRows(entries);
}

import type { ExportFormat } from "./export-format.js";
import type { ExportScopeRecord } from "./export-scope-record.js";

export type NewExport = {
  id: string;
  format: ExportFormat;
  scope: ExportScopeRecord;
  filename: string;
  actor: string;
  createdAt: Date;
};

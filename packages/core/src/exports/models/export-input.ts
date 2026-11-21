import type { ExportFormat, ExportScopeRecord } from "@hako/db";

export type ExportInput = {
  format: ExportFormat;
  scope: ExportScopeRecord;
};

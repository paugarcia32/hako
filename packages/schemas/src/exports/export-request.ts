import { z } from "zod";
import { ExportFormat } from "./export-format.js";
import { ExportScope } from "./export-scope.js";

export const ExportRequest = z.object({
  format: ExportFormat,
  scope: ExportScope.default({ kind: "library" }),
});
export type ExportRequest = z.infer<typeof ExportRequest>;

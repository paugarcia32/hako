import { z } from "zod";
import { ExportSummary } from "./export-summary.js";

export const ExportListResponse = z.object({ exports: z.array(ExportSummary) });
export type ExportListResponse = z.infer<typeof ExportListResponse>;

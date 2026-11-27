import { z } from "zod";
import { JobProgress } from "../jobs/job-progress.js";
import { ExportFormat } from "./export-format.js";
import { ExportScope } from "./export-scope.js";
import { ExportStatus } from "./export-status.js";

const count = z.number().int().nonnegative();

export const ExportSummary = z.object({
  id: z.string(),
  format: ExportFormat,
  scope: ExportScope,
  // Shown in the list; set for a project scope.
  projectName: z.string().optional(),
  status: ExportStatus,
  filename: z.string(),
  // Set once done.
  bytes: count.optional(),
  itemCount: count.optional(),
  fileCount: count.optional(),
  progress: JobProgress.optional(),
  errorCode: z.string().optional(),
  createdAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().optional(),
  // When the file is deleted (done exports only).
  expiresAt: z.iso.datetime().optional(),
});
export type ExportSummary = z.infer<typeof ExportSummary>;

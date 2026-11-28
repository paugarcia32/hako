import { z } from "zod";
import { JobProgress } from "../jobs/job-progress.js";
import { CsvProfile } from "./csv-profile.js";
import { ImportFetchProgress } from "./import-fetch-progress.js";
import { ImportFormat } from "./import-format.js";
import { ImportPreviewCounts } from "./import-preview-counts.js";
import { ImportResults } from "./import-results.js";
import { ImportStatus } from "./import-status.js";

export const ImportSummary = z.object({
  id: z.string(),
  filename: z.string(),
  format: ImportFormat,
  csvProfile: CsvProfile.optional(),
  status: ImportStatus,
  counts: ImportPreviewCounts.optional(),
  results: ImportResults.optional(),
  progress: JobProgress.optional(),
  fetch: ImportFetchProgress.optional(),
  errorCode: z.string().optional(),
  createdAt: z.iso.datetime(),
  readStartedAt: z.iso.datetime().optional(),
  readFinishedAt: z.iso.datetime().optional(),
  startedAt: z.iso.datetime().optional(),
  finishedAt: z.iso.datetime().optional(),
});
export type ImportSummary = z.infer<typeof ImportSummary>;

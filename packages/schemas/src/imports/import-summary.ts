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
  // Set once the file is read (`ready` and later).
  counts: ImportPreviewCounts.optional(),
  // Set once the import started.
  results: ImportResults.optional(),
  // The reading or importing job's progress while it runs.
  progress: JobProgress.optional(),
  fetch: ImportFetchProgress.optional(),
  // Set when `failed`: the reason, mapped to a text by the client.
  errorCode: z.string().optional(),
  createdAt: z.iso.datetime(),
  // When the file was read: how long reading took.
  readStartedAt: z.iso.datetime().optional(),
  readFinishedAt: z.iso.datetime().optional(),
  // Adding the items took startedAt → finishedAt.
  startedAt: z.iso.datetime().optional(),
  finishedAt: z.iso.datetime().optional(),
});
export type ImportSummary = z.infer<typeof ImportSummary>;

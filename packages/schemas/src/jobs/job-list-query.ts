import { z } from "zod";
import { JobListStatus } from "./job-list-status.js";

export const maxJobPageSize = 100;

export const JobListQuery = z.object({
  status: JobListStatus.default("active"),
  type: z.string().min(1).optional(),
  itemId: z.string().min(1).optional(),
  batchId: z.string().min(1).optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(maxJobPageSize).optional(),
});
export type JobListQuery = z.infer<typeof JobListQuery>;

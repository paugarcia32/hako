import { z } from "zod";
import { Job } from "./job.js";

export const JobListResponse = z.object({
  jobs: z.array(Job),
  nextCursor: z.string().optional(),
});
export type JobListResponse = z.infer<typeof JobListResponse>;

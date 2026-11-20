import { jobListStatuses } from "@hako/schemas";
import { z } from "zod";

export const JobsPageSearch = z.object({
  status: z.enum(jobListStatuses).optional().catch(undefined),
  type: z.string().min(1).optional().catch(undefined),
});
export type JobsPageSearch = z.infer<typeof JobsPageSearch>;

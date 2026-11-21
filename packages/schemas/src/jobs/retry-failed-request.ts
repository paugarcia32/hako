import { z } from "zod";

export const RetryFailedRequest = z.object({
  type: z.string().min(1).optional(),
  batchId: z.string().min(1).optional(),
});
export type RetryFailedRequest = z.infer<typeof RetryFailedRequest>;

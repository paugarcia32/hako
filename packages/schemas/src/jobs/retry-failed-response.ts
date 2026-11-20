import { z } from "zod";

export const RetryFailedResponse = z.object({ retried: z.number().int().nonnegative() });
export type RetryFailedResponse = z.infer<typeof RetryFailedResponse>;

import { z } from "zod";

export const FetchProgress = z.object({
  state: z.enum(["queued", "running", "retrying"]),
  attempt: z.number().int().positive(),
  maxAttempts: z.number().int().positive(),
});
export type FetchProgress = z.infer<typeof FetchProgress>;

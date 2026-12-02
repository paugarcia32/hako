import { z } from "zod";

export const HealthResponse = z.object({
  status: z.literal("ok"),
  version: z.string().min(1),
  // The largest file the server takes, in MB.
  maxFileMb: z.number().positive(),
});
export type HealthResponse = z.infer<typeof HealthResponse>;

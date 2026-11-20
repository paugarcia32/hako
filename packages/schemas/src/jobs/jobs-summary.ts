import { z } from "zod";

const count = z.number().int().nonnegative();

// Counts of user-visible jobs only; `failed` leaves dismissed ones out.
export const JobsSummary = z.object({
  running: count,
  queued: count,
  retrying: count,
  failed: count,
  byType: z.record(z.string(), z.object({ active: count, failed: count })),
  workers: z.number().int().positive(),
});
export type JobsSummary = z.infer<typeof JobsSummary>;

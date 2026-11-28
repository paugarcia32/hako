import { z } from "zod";

export const AgentSummary = z.object({
  id: z.string(),
  name: z.string(),
  deleted: z.boolean(),
  lastActivityAt: z.iso.datetime().optional(),
  recentActions: z.number().int().nonnegative(),
});
export type AgentSummary = z.infer<typeof AgentSummary>;

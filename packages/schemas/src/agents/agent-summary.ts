import { z } from "zod";

export const AgentSummary = z.object({
  // The API key id.
  id: z.string(),
  name: z.string(),
  // The key was deleted; its history stays.
  deleted: z.boolean(),
  lastActivityAt: z.iso.datetime().optional(),
  // Operations in the last 24 hours.
  recentActions: z.number().int().nonnegative(),
});
export type AgentSummary = z.infer<typeof AgentSummary>;

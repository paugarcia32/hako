import { z } from "zod";

export const agentSessionGapLimits = { min: 5, max: 1440 } as const;

export const AgentSessionGapMinutes = z
  .number()
  .int()
  .min(agentSessionGapLimits.min)
  .max(agentSessionGapLimits.max);
export type AgentSessionGapMinutes = z.infer<typeof AgentSessionGapMinutes>;

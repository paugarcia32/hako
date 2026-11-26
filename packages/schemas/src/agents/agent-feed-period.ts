import { z } from "zod";

export const agentFeedPeriods = ["1d", "7d", "30d", "all"] as const;

export const AgentFeedPeriod = z.enum(agentFeedPeriods);
export type AgentFeedPeriod = z.infer<typeof AgentFeedPeriod>;

export const defaultAgentFeedPeriod: AgentFeedPeriod = "7d";

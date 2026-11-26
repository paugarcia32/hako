import type { AgentFeedPeriod } from "@hako/schemas";

export type AgentFeedQuery = {
  agentId?: string;
  period: AgentFeedPeriod;
  cursor?: string;
};

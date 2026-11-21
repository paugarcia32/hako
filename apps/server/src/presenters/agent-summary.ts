import type { AgentRecord } from "@hako/core/history";
import type { AgentSummary } from "@hako/schemas";

export function toAgentSummary(agent: AgentRecord): AgentSummary {
  const body: AgentSummary = {
    id: agent.id,
    name: agent.name,
    deleted: agent.deleted,
    recentActions: agent.recentActions,
  };
  if (agent.lastActivityAt) body.lastActivityAt = agent.lastActivityAt.toISOString();
  return body;
}

import type { AgentFeedView } from "@hako/core/history";
import type { AgentFeedOperation } from "@hako/schemas";
import { toAgentOperation } from "./agent-operation.js";

export function toAgentFeedOperation(
  operation: AgentFeedView["operations"][number],
): AgentFeedOperation {
  const { id, name, deleted } = operation.agent;
  return { ...toAgentOperation(operation), agent: { id, name, deleted } };
}

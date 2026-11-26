import type { AgentOperationView } from "@hako/core/history";
import type { AgentOperation } from "@hako/schemas";

export function toAgentOperation(operation: AgentOperationView): AgentOperation {
  const body: AgentOperation = {
    id: operation.id,
    label: operation.label,
    kind: operation.kind,
    createdAt: operation.createdAt.toISOString(),
    session: {
      id: operation.session.id,
      startedAt: operation.session.startedAt.toISOString(),
      endedAt: operation.session.endedAt.toISOString(),
      size: operation.session.size,
      position: operation.session.position,
    },
    targets: operation.targets,
    targetCount: operation.targetCount,
  };
  if (operation.undoneAt) body.undoneAt = operation.undoneAt.toISOString();
  return body;
}

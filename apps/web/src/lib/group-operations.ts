import type { AgentOperation } from "@hako/schemas";
import type { OperationSessionGroup } from "../models/operation-session-group.js";

export function groupOperationsBySession(operations: AgentOperation[]): OperationSessionGroup[] {
  const groups = new Map<string, OperationSessionGroup>();
  for (const operation of operations) {
    const group = groups.get(operation.session.id);
    if (group) group.operations.push(operation);
    else groups.set(operation.session.id, { session: operation.session, operations: [operation] });
  }
  return [...groups.values()];
}

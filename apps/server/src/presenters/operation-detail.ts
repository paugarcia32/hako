import type { OperationDetailView } from "@hako/core/history";
import type { OperationDetail } from "@hako/schemas";
import { toAgentOperation } from "./agent-operation.js";
import { toAgentSummary } from "./agent-summary.js";

export function toOperationDetail(view: OperationDetailView): OperationDetail {
  const body: OperationDetail = {
    agent: toAgentSummary(view.agent),
    operation: toAgentOperation(view.operation),
    changes: view.changes,
    canUndo: !view.undoBlockedReason,
  };
  if (view.olderId) body.olderId = view.olderId;
  if (view.newerId) body.newerId = view.newerId;
  if (view.undoBlockedReason) body.undoBlockedReason = view.undoBlockedReason;
  return body;
}

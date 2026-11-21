import type { OperationChange, OperationDetail } from "@hako/schemas";
import type { AgentOperationView } from "./agent-operation-view.js";
import type { AgentRecord } from "./agent-record.js";

export type OperationDetailView = {
  agent: AgentRecord;
  operation: AgentOperationView;
  changes: OperationChange[];
  olderId?: string;
  newerId?: string;
  undoBlockedReason?: NonNullable<OperationDetail["undoBlockedReason"]>;
};

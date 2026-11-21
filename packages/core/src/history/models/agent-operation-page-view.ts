import type { AgentOperationView } from "./agent-operation-view.js";
import type { AgentRecord } from "./agent-record.js";

export type AgentOperationPageView = {
  agent: AgentRecord;
  operations: AgentOperationView[];
  nextCursor?: string;
};

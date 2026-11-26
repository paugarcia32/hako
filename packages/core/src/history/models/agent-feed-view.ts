import type { AgentOperationView } from "./agent-operation-view.js";
import type { AgentRecord } from "./agent-record.js";

export type AgentFeedView = {
  operations: (AgentOperationView & { agent: AgentRecord })[];
  nextCursor?: string;
};

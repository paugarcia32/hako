import type { SessionUndoResponse } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { AgentOperationPageView } from "./agent-operation-page-view.js";
import type { AgentRecord } from "./agent-record.js";
import type { OperationDetailView } from "./operation-detail-view.js";

export type HistoryService = {
  listAgents(actor: Actor): AgentRecord[];
  listOperations(actor: Actor, keyId: string, cursor?: string): AgentOperationPageView;
  getOperation(actor: Actor, operationId: string): OperationDetailView;
  undoSession(actor: Actor, keyId: string, sessionId: string): SessionUndoResponse;
};

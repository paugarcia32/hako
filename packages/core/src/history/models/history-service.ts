import type { SessionUndoResponse } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { AgentFeedQuery } from "./agent-feed-query.js";
import type { AgentFeedView } from "./agent-feed-view.js";
import type { AgentOperationPageView } from "./agent-operation-page-view.js";
import type { AgentRecord } from "./agent-record.js";
import type { OperationDetailView } from "./operation-detail-view.js";

export type HistoryService = {
  listAgents(actor: Actor): AgentRecord[];
  listOperations(actor: Actor, keyId: string, cursor?: string): AgentOperationPageView;
  listFeed(actor: Actor, query: AgentFeedQuery): AgentFeedView;
  getOperation(actor: Actor, operationId: string): OperationDetailView;
  undoSession(actor: Actor, keyId: string, sessionId: string): SessionUndoResponse;
};

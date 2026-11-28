import type { AgentActorRecord } from "./agent-actor-record.js";
import type { AgentFeedQuery } from "./agent-feed-query.js";
import type { AgentOperationPage } from "./agent-operation-page.js";
import type { AgentOperationQuery } from "./agent-operation-query.js";
import type { AgentOperationRecord } from "./agent-operation-record.js";
import type { NewOperation } from "./new-operation.js";
import type { OperationNeighbours } from "./operation-neighbours.js";
import type { OperationRecord } from "./operation-record.js";

export type OperationsRepository = {
  insert(operation: NewOperation, sessionGapMs: number): void;
  recomputeSessions(sessionGapMs: number): void;
  findById(id: string): OperationRecord | undefined;
  setLabel(id: string, label: string): void;
  markUndone(id: string, at: Date): void;
  delete(id: string): void;
  listAgentActors(since: Date): AgentActorRecord[];
  listAgentPage(query: AgentOperationQuery): AgentOperationPage;
  listAgentFeed(query: AgentFeedQuery): AgentOperationPage;
  findAgentOperation(id: string): AgentOperationRecord | undefined;
  listSession(actor: string, sessionId: string): AgentOperationRecord[];
  findNeighbours(
    operation: Pick<OperationRecord, "id" | "actor" | "createdAt">,
  ): OperationNeighbours;
};

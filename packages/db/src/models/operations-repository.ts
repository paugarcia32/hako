import type { AgentActorRecord } from "./agent-actor-record.js";
import type { AgentFeedQuery } from "./agent-feed-query.js";
import type { AgentOperationPage } from "./agent-operation-page.js";
import type { AgentOperationQuery } from "./agent-operation-query.js";
import type { AgentOperationRecord } from "./agent-operation-record.js";
import type { NewOperation } from "./new-operation.js";
import type { OperationNeighbours } from "./operation-neighbours.js";
import type { OperationRecord } from "./operation-record.js";

export type OperationsRepository = {
  // Joins the actor's latest session when it is at most `sessionGapMs` older, or starts one.
  insert(operation: NewOperation, sessionGapMs: number): void;
  recomputeSessions(sessionGapMs: number): void;
  findById(id: string): OperationRecord | undefined;
  setLabel(id: string, label: string): void;
  markUndone(id: string, at: Date): void;
  delete(id: string): void;
  // Every `apiKey:` actor with operations; `recentCount` counts the ones since `since`.
  listAgentActors(since: Date): AgentActorRecord[];
  listAgentPage(query: AgentOperationQuery): AgentOperationPage;
  // Every agent's operations, newest first; sessions are still per agent.
  listAgentFeed(query: AgentFeedQuery): AgentOperationPage;
  findAgentOperation(id: string): AgentOperationRecord | undefined;
  // Newest first.
  listSession(actor: string, sessionId: string): AgentOperationRecord[];
  findNeighbours(
    operation: Pick<OperationRecord, "id" | "actor" | "createdAt">,
  ): OperationNeighbours;
};

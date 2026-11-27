export type AgentOperationRow = {
  id: string;
  actor: string;
  actorName: string | null;
  label: string;
  undoesOperationId: string | null;
  undoneAt: number | null;
  createdAt: number;
  sessionId: string;
  sessionStartedAt: number;
  sessionEndedAt: number;
  sessionSize: number;
  sessionPosition: number;
};

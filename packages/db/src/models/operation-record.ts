export type OperationRecord = {
  id: string;
  actor: string;
  actorName?: string;
  label: string;
  undoesOperationId?: string;
  undoneAt?: Date;
  createdAt: Date;
  sessionId: string;
};

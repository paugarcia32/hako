export type OperationRecord = {
  id: string;
  actor: string;
  actorName?: string;
  label: string;
  undoOf?: string;
  undoneAt?: Date;
  createdAt: Date;
};

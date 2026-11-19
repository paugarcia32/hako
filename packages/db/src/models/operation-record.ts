export type OperationRecord = {
  id: string;
  actor: string;
  label: string;
  undoOf?: string;
  undoneAt?: Date;
  createdAt: Date;
};

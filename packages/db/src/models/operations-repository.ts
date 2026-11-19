import type { OperationRecord } from "./operation-record.js";

export type OperationsRepository = {
  insert(operation: OperationRecord): void;
  findById(id: string): OperationRecord | undefined;
  setLabel(id: string, label: string): void;
  markUndone(id: string, at: Date): void;
  delete(id: string): void;
};
